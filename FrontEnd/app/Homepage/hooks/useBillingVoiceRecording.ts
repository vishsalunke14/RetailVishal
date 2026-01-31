import { useState, useRef, useEffect, useCallback } from 'react';
import { Platform } from 'react-native';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import * as FileSystem from 'expo-file-system/legacy';
import { resolveBaseUrl, convertWebSocketUrl, speakText } from '../../../utils/voiceUtils';
import { getUserData } from '../../../utils/auth';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

interface WebSocketMessage {
  type: 'speak' | 'acknowledge' | 'error';
  text?: string;
  step?: string;
  recognized?: string;
  status?: 'success' | 'error' | 'cancelled';
  invoice_number?: string;
  total_amount?: number;
  cart?: any[];
  cart_item?: any;
  error_message?: string;
}

interface CollectedBillingData {
  cart: any[];
  currentItem?: any;
  total?: number;
  invoiceNumber?: string;
}

export const useBillingVoiceRecording = (onSuccess?: () => void) => {
  const { showAlert } = useAppAlert();
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [currentStep, setCurrentStep] = useState<string>('');
  const [collectedBillingData, setCollectedBillingData] = useState<CollectedBillingData>({ cart: [] });
  const [currentQuestion, setCurrentQuestion] = useState<string>('');
  const [lastRecognized, setLastRecognized] = useState<string>('');

  const wsRef = useRef<WebSocket | null>(null);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const isListeningRef = useRef<boolean>(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const isClosingRef = useRef<boolean>(false);

  useEffect(() => {
    recordingRef.current = recording;
  }, [recording]);


  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  useEffect(() => {
    (async () => {
      try {
        await Audio.requestPermissionsAsync();
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });
      } catch (err) {
        console.error('Failed to get audio permissions', err);
      }
    })();

    return () => {
      if (Platform.OS === 'web') {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
        if (audioStreamRef.current) {
          audioStreamRef.current.getTracks().forEach(track => track.stop());
          audioStreamRef.current = null;
        }
        mediaRecorderRef.current = null;
        audioChunksRef.current = [];
      } else {
        const currentRecording = recordingRef.current;
        if (currentRecording) {
          try {
            currentRecording.stopAndUnloadAsync();
          } catch (e) {
            // Ignore if already unloaded
          }
        }
      }
      if (wsRef.current) {
        isClosingRef.current = true;
        wsRef.current.close();
      }
    };
  }, []);

  const startRecording = useCallback(async (): Promise<void> => {
    try {
      if (Platform.OS === 'web') {
        try {
          const isSecure = window.location.protocol === 'https:' ||
            window.location.hostname === 'localhost' ||
            window.location.hostname === '127.0.0.1';

          if (!isSecure) {
            showAlert({
              type: 'error',
              title: 'Microphone Access',
              message: 'Microphone access requires HTTPS or localhost. Please use HTTPS or run on localhost.',
            });
            return;
          }

          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          stream.getTracks().forEach(track => track.stop());
        } catch (webErr: any) {
          console.error('❌ Web microphone permission error:', webErr);
          let errorMsg = 'Microphone permission denied. ';

          if (webErr.name === 'NotAllowedError' || webErr.name === 'PermissionDeniedError') {
            errorMsg += 'Please allow microphone access in your browser settings and try again.';
          } else if (webErr.name === 'NotFoundError') {
            errorMsg += 'No microphone found. Please connect a microphone and try again.';
          } else if (webErr.name === 'NotReadableError') {
            errorMsg += 'Microphone is already in use by another application.';
          } else {
            errorMsg += `Error: ${webErr.message}`;
          }

          showAlert({
            type: 'error',
            title: 'Microphone Permission',
            message: errorMsg,
          });
          return;
        }
      } else {
        const { status } = await Audio.requestPermissionsAsync();

        if (status !== 'granted') {
          showAlert({
            type: 'error',
            title: 'Microphone Permission',
            message: 'Microphone permission is required to record audio. Please enable it in your device settings.',
          });
          return;
        }

        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
          shouldDuckAndroid: true,
          playThroughEarpieceAndroid: false,
        });
      }

      const currentRecording = recording || recordingRef.current;
      if (currentRecording) {
        try {
          const status = await currentRecording.getStatusAsync();
          if (status.isRecording || status.canRecord) {
            await currentRecording.stopAndUnloadAsync();
          }
        } catch (e) {
          // Ignore if already unloaded
        }
        setRecording(null);
        recordingRef.current = null;
      }

      if (Platform.OS === 'web') {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            }
          });
          audioStreamRef.current = stream;

          let mimeType = 'audio/webm;codecs=opus';
          if (!MediaRecorder.isTypeSupported(mimeType)) {
            mimeType = 'audio/webm';
            if (!MediaRecorder.isTypeSupported(mimeType)) {
              mimeType = 'audio/ogg;codecs=opus';
              if (!MediaRecorder.isTypeSupported(mimeType)) {
                mimeType = '';
              }
            }
          }

          const mediaRecorderOptions = mimeType ? { mimeType } : undefined;
          const mediaRecorder = new MediaRecorder(stream, mediaRecorderOptions);
          mediaRecorderRef.current = mediaRecorder;
          audioChunksRef.current = [];

          mediaRecorder.ondataavailable = (event) => {
            if (event.data && event.data.size > 0) {
              audioChunksRef.current.push(event.data);
            }
          };

          mediaRecorder.onerror = (event) => {
            console.error('❌ MediaRecorder error:', event);
          };

          mediaRecorder.start(1000);
          setIsRecording(true);

          const dummyRecording = {
            getURI: () => null,
            stopAndUnloadAsync: async () => {
              if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
                mediaRecorderRef.current.stop();
              }
              if (audioStreamRef.current) {
                audioStreamRef.current.getTracks().forEach(track => track.stop());
                audioStreamRef.current = null;
              }
            },
            getStatusAsync: async () => ({
              isRecording: mediaRecorderRef.current?.state === 'recording',
              canRecord: true,
            }),
          } as any;

          setRecording(dummyRecording);
        } catch (webErr: any) {
          console.error('❌ Failed to start web recording:', webErr);
          throw webErr;
        }
      } else {
        const { recording: newRecording } = await Audio.Recording.createAsync(
          {
            ...Audio.RecordingOptionsPresets.HIGH_QUALITY,
            android: {
              extension: '.m4a',
              outputFormat: Audio.AndroidOutputFormat.MPEG_4,
              audioEncoder: Audio.AndroidAudioEncoder.AAC,
              sampleRate: 44100,
              numberOfChannels: 2,
              bitRate: 128000,
            },
            ios: {
              extension: '.m4a',
              outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
              audioQuality: Audio.IOSAudioQuality.HIGH,
              sampleRate: 44100,
              numberOfChannels: 2,
              bitRate: 128000,
            },
          },
          (status) => {
            if (status.isRecording) {
              setIsRecording(true);
            }
          }
        );

        setRecording(newRecording);
        setIsRecording(true);
      }
    } catch (err: any) {
      console.error('❌ Failed to start recording', err);
      let errorMessage = 'Failed to start recording. Please check microphone permissions.';

      if (err.message?.includes('device not found') || err.message?.includes('NotFoundError')) {
        errorMessage = 'Microphone not found. Please ensure your device has a microphone and it is not being used by another application.';
      } else if (err.message?.includes('permission') || err.message?.includes('PermissionDeniedError')) {
        if (Platform.OS === 'web') {
          errorMessage = 'Microphone permission denied. Please click the lock icon in your browser address bar and allow microphone access, then try again.';
        } else {
          errorMessage = 'Microphone permission denied. Please enable microphone access in your device settings.';
        }
      } else if (err.message?.includes('NotAllowedError')) {
        errorMessage = 'Microphone access denied. Please allow microphone access in your browser settings.';
      }

      showAlert({
        type: 'error',
        title: 'Recording Error',
        message: errorMessage,
      });
      throw err;
    }
  }, [recording]);

  const stopRecording = useCallback(async (): Promise<string | null> => {
    if (Platform.OS === 'web') {
      return new Promise((resolve) => {
        const mediaRecorder = mediaRecorderRef.current;

        if (!mediaRecorder || mediaRecorder.state === 'inactive') {
          setIsRecording(false);
          resolve(null);
          return;
        }

        try {
          setIsRecording(false);

          if (mediaRecorder.state === 'recording') {
            mediaRecorder.requestData();
          }

          mediaRecorder.onstop = async () => {
            try {
              if (audioChunksRef.current.length === 0) {
                resolve(null);
                return;
              }

              const blobType = audioChunksRef.current[0]?.type || 'audio/webm';
              const audioBlob = new Blob(audioChunksRef.current, { type: blobType });

              if (audioBlob.size === 0) {
                resolve(null);
                return;
              }

              const reader = new FileReader();
              reader.onloadend = () => {
                const base64Audio = reader.result as string;
                const base64Data = base64Audio.split(',')[1] || base64Audio;

                audioChunksRef.current = [];
                if (audioStreamRef.current) {
                  audioStreamRef.current.getTracks().forEach(track => track.stop());
                  audioStreamRef.current = null;
                }
                mediaRecorderRef.current = null;
                setRecording(null);
                recordingRef.current = null;

                resolve(base64Data);
              };

              reader.onerror = () => {
                audioChunksRef.current = [];
                if (audioStreamRef.current) {
                  audioStreamRef.current.getTracks().forEach(track => track.stop());
                  audioStreamRef.current = null;
                }
                mediaRecorderRef.current = null;
                setRecording(null);
                recordingRef.current = null;
                resolve(null);
              };

              reader.readAsDataURL(audioBlob);
            } catch (err: any) {
              console.error('❌ Failed to process web audio:', err);
              resolve(null);
            }
          };

          mediaRecorder.stop();
        } catch (err: any) {
          console.error('❌ Failed to stop web recording:', err);
          setIsRecording(false);
          resolve(null);
        }
      });
    }

    const currentRecording = recordingRef.current || recording;

    if (!currentRecording) {
      return null;
    }

    try {
      setIsRecording(false);

      const uri = currentRecording.getURI();

      if (!uri) {
        try {
          await currentRecording.stopAndUnloadAsync();
        } catch (e) {
          // Ignore if already unloaded
        }
        setRecording(null);
        recordingRef.current = null;
        return null;
      }

      await currentRecording.stopAndUnloadAsync();

      const base64Audio = await FileSystem.readAsStringAsync(uri, {
        encoding: 'base64' as any,
      });

      setRecording(null);
      recordingRef.current = null;
      return base64Audio;
    } catch (err: any) {
      // Suppress specific errors that are expected during quick interactions or cleanup
      if (err.message && (
        err.message.includes('already been unloaded') ||
        err.message.includes('no valid audio data has been received') ||
        err.message.includes('Stop encountered an error')
      )) {
        setRecording(null);
        recordingRef.current = null;
        return null;
      }

      console.error('❌ Failed to stop recording', err);
      setRecording(null);
      recordingRef.current = null;
      return null;
    }
  }, [recording]);

  const sendAudioToServer = useCallback(async () => {
    if (!isListeningRef.current) {
      return;
    }

    const currentRecording = recordingRef.current;
    if (!currentRecording) {
      return;
    }

    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      return;
    }

    try {
      const audioBase64 = await stopRecording();

      if (audioBase64) {
        const message = JSON.stringify({
          type: 'audio',
          audio: audioBase64,
        });
        wsRef.current.send(message);
        setIsListening(false);
        isListeningRef.current = false;
      }
    } catch (err) {
      console.error('❌ Error sending audio:', err);
    }
  }, [stopRecording]);

  const handleWebSocketMessage = useCallback(async (message: WebSocketMessage) => {
    if (message.recognized) {
      setLastRecognized(message.recognized);
    }

    if (message.type === 'speak') {
      if (recording && isListening) {
        await stopRecording();
      }

      if (message.text) {
        speakText(message.text, 'en-IN');
        setCurrentStep(message.step || '');
        setCurrentQuestion(message.text);

        // Update collected data
        if (message.cart_item) {
          setCollectedBillingData(prev => ({
            ...prev,
            cart: [...(prev.cart || []), message.cart_item],
            currentItem: message.cart_item
          }));
        }

        if (message.status === 'success' || message.status === 'error' || message.status === 'cancelled') {
          setIsProcessing(false);
          setIsListening(false);
          isListeningRef.current = false;
          if (recording) {
            await stopRecording();
          }
          if (message.status === 'success') {
            setCollectedBillingData(prev => ({
              ...prev,
              total: message.total_amount,
              invoiceNumber: message.invoice_number,
              cart: message.cart || prev.cart
            }));
            showAlert({
              type: 'success',
              title: 'Success',
              message: `Invoice ${message.invoice_number} created successfully! Total: ₹${message.total_amount}`,
              primaryLabel: 'OK',
              onPrimaryPress: () => {
                setCollectedBillingData({ cart: [] });
                setCurrentQuestion('');
                setLastRecognized('');
                onSuccess?.();
              },
            });
          } else if (message.status === 'error') {
            showAlert({
              type: 'error',
              title: 'Error',
              message: message.error_message || 'An error occurred.',
            });
          }
          return;
        }

        setTimeout(async () => {
          setIsListening(true);
          isListeningRef.current = true;
          try {
            await startRecording();

            setTimeout(() => {
              const currentRecording = recordingRef.current;
              const currentlyListening = isListeningRef.current;

              if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
                if (currentRecording && currentlyListening) {
                  sendAudioToServer();
                }
              }
            }, 5000);
          } catch (recordingError) {
            console.error('❌ Failed to start recording:', recordingError);
            setIsListening(false);
            isListeningRef.current = false;
          }
        }, 1500);
      }
    } else if (message.type === 'error') {
      if (recording && isListening) {
        await stopRecording();
      }
      if (message.text) {
        speakText(message.text, 'en-IN');
        setCurrentQuestion(message.text);
        setTimeout(async () => {
          setIsListening(true);
          isListeningRef.current = true;
          await startRecording();

          setTimeout(() => {
            const currentRecording = recordingRef.current;
            const currentlyListening = isListeningRef.current;
            if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
              if (currentRecording && currentlyListening) {
                sendAudioToServer();
              }
            }
          }, 5000);
        }, 1500);
      }
    }
  }, [recording, isListening, stopRecording, startRecording, sendAudioToServer, currentStep, onSuccess]);

  const handleMicPress = useCallback(async () => {
    if (isProcessing) {
      if (wsRef.current) {
        isClosingRef.current = true;
        wsRef.current.send(JSON.stringify({ type: 'cancel' }));
        wsRef.current.close();
        wsRef.current = null;
      }
      if (recording) {
        await stopRecording();
      }
      setIsProcessing(false);
      setIsListening(false);
      isListeningRef.current = false;
      Speech.stop();
      setCollectedBillingData({ cart: [] });
      setCurrentQuestion('');
      setLastRecognized('');
      return;
    }

    try {
      setIsProcessing(true);
      setCollectedBillingData({ cart: [] });
      setCurrentQuestion('');
      setLastRecognized('');
      isClosingRef.current = false;

      const userData = await getUserData();
      const userId = userData?.id || 1;

      const base = resolveBaseUrl();
      const wsBase = convertWebSocketUrl(base);
      const wsUrl = `${wsBase}/ws/billing/en-IN`;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      const connectionTimeout = setTimeout(() => {
        if (ws.readyState === WebSocket.CONNECTING) {
          console.error('WebSocket connection timeout');
          ws.close();
          showAlert({
            type: 'error',
            title: 'Connection Timeout',
            message: 'Unable to connect to voice service. Please ensure the AI server is running on http://localhost:8000',
          });
          setIsProcessing(false);
          setIsListening(false);
          isListeningRef.current = false;
        }
      }, 10000);

      ws.onopen = async () => {
        clearTimeout(connectionTimeout);
        ws.send(JSON.stringify({ user_id: userId }));
      };

      ws.onmessage = async (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          await handleWebSocketMessage(message);
        } catch (err) {
          console.error('Error parsing WebSocket message:', err);
        }
      };

      ws.onerror = (error) => {
        clearTimeout(connectionTimeout);

        let errorMessage = 'Failed to connect to voice service. ';
        if (Platform.OS === 'web') {
          errorMessage += 'Make sure the AI server is running on http://localhost:8000. ';
          errorMessage += 'Try refreshing the page or check browser console for details.';
        } else {
          errorMessage += 'Please check if the server is running.';
        }

        showAlert({
          type: 'error',
          title: 'Connection Error',
          message: errorMessage,
        });
        setIsProcessing(false);
        setIsListening(false);
        isListeningRef.current = false;
        if (recording) {
          stopRecording();
        }
      };

      ws.onclose = (event) => {
        clearTimeout(connectionTimeout);

        if (isClosingRef.current) {
          // Intentional close, do nothing
          wsRef.current = null;
          setIsProcessing(false);
          setIsListening(false);
          isListeningRef.current = false;
          if (recording) {
            stopRecording();
          }
          Speech.stop();
          return;
        }

        if (!event.wasClean && event.code !== 1000) {
          let errorMessage = 'Connection closed unexpectedly. ';
          if (event.code === 1006) {
            errorMessage += 'Unable to connect to server. ';
            if (Platform.OS === 'web') {
              errorMessage += 'Make sure the AI server is running on http://localhost:8000.';
            } else {
              errorMessage += 'Please check if the server is running.';
            }
            showAlert({
              type: 'error',
              title: 'Connection Failed',
              message: errorMessage,
            });
          }
        }

        wsRef.current = null;
        setIsProcessing(false);
        setIsListening(false);
        isListeningRef.current = false;
        if (recording) {
          stopRecording();
        }
        Speech.stop();
      };

    } catch (err: any) {
      console.error('Voice session error:', err);
      showAlert({
        type: 'error',
        title: 'Error',
        message: `Failed to start voice session: ${err.message}`,
      });
      setIsProcessing(false);
      setIsListening(false);
      isListeningRef.current = false;
      if (recording) {
        await stopRecording();
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    }
  }, [isProcessing, recording, stopRecording, handleWebSocketMessage]);

  return {
    isProcessing,
    isRecording,
    isListening,
    currentStep,
    collectedBillingData,
    currentQuestion,
    lastRecognized,
    handleMicPress,
    sendAudioToServer,
  };
};

