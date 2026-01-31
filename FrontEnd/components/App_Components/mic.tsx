import React, { useState, useEffect, useRef } from 'react';
import { View, TouchableOpacity, StyleSheet, Platform, Text } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import * as FileSystem from 'expo-file-system/legacy';
import Constants from 'expo-constants';
import { getUserData } from '../../utils/auth';
import { useAppAlert } from '../App_Components/AppAlertProvider';

interface WebSocketMessage {
  type: 'speak' | 'acknowledge' | 'error';
  text?: string;
  recognized?: string;
  step?: string;
  status?: string;
  error_message?: string;
}

const MicFloatingButton = () => {
  const { showAlert } = useAppAlert();
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const [currentStep, setCurrentStep] = useState<string>('');

  useEffect(() => {
    // Request audio permissions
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
      // Cleanup: stop recording and close WebSocket
      if (recording) {
        recording.stopAndUnloadAsync();
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const resolveBaseUrl = () => {
    const envBase = (process.env.EXPO_PUBLIC_VOICE_API_BASE_URL || '').toString().trim();
    
    // Check if running in development mode
    const isDev = process.env.EXPO_PUBLIC_ENV === 'development' || 
                  process.env.NODE_ENV === 'development' ||
                  __DEV__;
    
    // If env var is set, use it but handle platform-specific localhost replacement
    if (envBase) {
      let url = envBase.replace(/\/$/, '');
      
      // If it's localhost and we're on Android/iOS, replace with appropriate address
      if (isDev && url.includes('localhost')) {
        if (Platform.OS === 'android') {
          // Android emulator uses 10.0.2.2 to access host machine
          // For physical device, get IP from debuggerHost
          const debuggerHost = Constants.manifest?.debuggerHost || Constants.expoConfig?.hostUri;
          if (debuggerHost) {
            const ip = debuggerHost.split(':')[0];
            return url.replace('localhost', ip);
          }
          return url.replace('localhost', '10.0.2.2');
        } else if (Platform.OS === 'ios') {
          // iOS simulator uses localhost, but physical device needs IP
          const debuggerHost = Constants.manifest?.debuggerHost || Constants.expoConfig?.hostUri;
          if (debuggerHost) {
            const ip = debuggerHost.split(':')[0];
            return url.replace('localhost', ip);
          }
        }
      }
      return url;
    }
    
    // Development mode: use IP address for Android/iOS, localhost for web
    if (isDev) {
      if (Platform.OS === 'android') {
        // Get the development machine's IP address from Expo
        const debuggerHost = Constants.manifest?.debuggerHost || Constants.expoConfig?.hostUri;
        if (debuggerHost) {
          const ip = debuggerHost.split(':')[0];
          return `http://${ip}:8000`;
        }
        // Android emulator fallback
        return 'http://10.0.2.2:8000';
      } else if (Platform.OS === 'ios') {
        // Get the development machine's IP address from Expo
        const debuggerHost = Constants.manifest?.debuggerHost || Constants.expoConfig?.hostUri;
        if (debuggerHost) {
          const ip = debuggerHost.split(':')[0];
          return `http://${ip}:8000`;
        }
        // iOS simulator uses localhost
        return 'http://localhost:8000';
      }
      // Web platform uses localhost
      return 'http://localhost:8000';
    }
    
    // Production default
    return 'https://ai.retailbilling.ltd';
  };

  const convertWebSocketUrl = (baseUrl: string): string => {
    // Convert http:// to ws:// and https:// to wss://
    let wsUrl = baseUrl.replace(/^http/, 'ws');
    
    // On web, use 127.0.0.1 instead of localhost for better compatibility
    if (Platform.OS === 'web' && wsUrl.includes('localhost')) {
      wsUrl = wsUrl.replace('localhost', '127.0.0.1');
    }
    
    return wsUrl;
  };

  const startRecording = async (): Promise<void> => {
    try {
      // Web platform: Use browser's native getUserMedia API for better permission handling
      if (Platform.OS === 'web') {
        try {
          // Check if we're on HTTPS or localhost (required for microphone access)
          const isSecure = typeof window !== 'undefined' && (
            window.location.protocol === 'https:' || 
            window.location.hostname === 'localhost' || 
            window.location.hostname === '127.0.0.1'
          );
          
          if (!isSecure) {
            showAlert({
              type: 'error',
              title: 'Microphone Access',
              message: 'Microphone access requires HTTPS or localhost. Please use HTTPS or run on localhost.',
            });
            return;
          }

          // Request microphone access using browser's MediaDevices API
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          // Stop the stream immediately - we'll create a new one for recording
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
        // Mobile platforms: Use Expo Audio API
        const { status } = await Audio.requestPermissionsAsync();
        if (status !== 'granted') {
          showAlert({
            type: 'error',
            title: 'Microphone Permission',
            message: 'Microphone permission is required to record audio. Please enable it in your device settings.',
          });
          return;
        }

        // Set audio mode for recording (mobile only)
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
          shouldDuckAndroid: true,
          playThroughEarpieceAndroid: false,
        });
      }

      // Safely stop existing recording if any
      if (recording) {
        try {
          const status = await recording.getStatusAsync();
          if (status.isRecording || status.canRecord) {
            await recording.stopAndUnloadAsync();
          }
        } catch (e) {
          // Ignore if already unloaded
        }
        setRecording(null);
      }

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
          web: {
            mimeType: 'audio/webm',
            bitsPerSecond: 128000,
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
    } catch (err: any) {
      console.error('Failed to start recording', err);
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
    }
  };

  const stopRecording = async (): Promise<string | null> => {
    if (!recording) {
      return null;
    }

    try {
      setIsRecording(false);
      
      // Get URI BEFORE stopping and unloading
      const uri = recording.getURI();
      if (!uri) {
        // If no URI, just clean up
        try {
          await recording.stopAndUnloadAsync();
        } catch (e) {
          // Ignore if already unloaded
        }
        setRecording(null);
        return null;
      }

      // Stop and unload
      await recording.stopAndUnloadAsync();
      
      // Read the audio file as base64
      const base64Audio = await FileSystem.readAsStringAsync(uri, {
        encoding: 'base64' as any,
      });

      setRecording(null);
      return base64Audio;
    } catch (err: any) {
      console.error('Failed to stop recording', err);
      // If recording is already unloaded, just clean up state
      if (err.message?.includes('already been unloaded')) {
        setRecording(null);
        return null;
      }
      return null;
    }
  };

  const speakText = (text: string, langCode: string = 'en-IN') => {
    if (!text) return;
    
    // Use expo-speech for TTS on mobile device
    Speech.speak(text, {
      language: langCode,
      pitch: 1.0,
      rate: 1.0,
      onDone: () => {
        // Speech finished
      },
      onStopped: () => {
        // Speech stopped
      },
      onError: (error) => {
        console.error('Speech error:', error);
      },
    });
  };

  const sendAudioToServer = async () => {
    if (!isListening || !recording || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      return;
    }

    try {
      const audioBase64 = await stopRecording();
      if (audioBase64) {
        wsRef.current.send(JSON.stringify({
          type: 'audio',
          audio: audioBase64,
        }));
        setIsListening(false);
      }
    } catch (err) {
      console.error('Error sending audio:', err);
    }
  };

  const handleWebSocketMessage = async (message: WebSocketMessage) => {
    if (message.type === 'speak') {
      // Stop any ongoing recording first
      if (recording && isListening) {
        await stopRecording();
      }

      // Server wants us to speak this text
      if (message.text) {
        speakText(message.text, 'en-IN');
        setCurrentStep(message.step || '');
        
        // If status is complete, end the session
        if (message.status === 'success' || message.status === 'error') {
          setIsProcessing(false);
          setIsListening(false);
          if (recording) {
            await stopRecording();
          }
          if (message.status === 'success') {
            showAlert({
              type: 'success',
              title: 'Success',
              message: 'Item added successfully!',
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

        // Wait for speech to finish, then start listening
        setTimeout(async () => {
          setIsListening(true);
          await startRecording();
          
          // Auto-send after 3 seconds of silence or manual stop
          setTimeout(() => {
            if (isListening && recording) {
              sendAudioToServer();
            }
          }, 5000); // Wait 5 seconds for user to finish speaking
        }, 1500); // Wait 1.5 seconds after speaking before starting to listen
      }
    } else if (message.type === 'acknowledge') {
      // Server acknowledged our input
      setIsListening(false);
      if (recording) {
        await stopRecording();
      }
    } else if (message.type === 'error') {
      // Server wants us to retry
      if (recording && isListening) {
        await stopRecording();
      }
      if (message.text) {
        speakText(message.text, 'en-IN');
        // Continue listening after speaking
        setTimeout(async () => {
          setIsListening(true);
          await startRecording();
          
          // Auto-send after silence
          setTimeout(() => {
            if (isListening && recording) {
              sendAudioToServer();
            }
          }, 5000);
        }, 1500);
      }
    }
  };

  const onPress = async () => {
    if (isProcessing) {
      // If already processing, stop the session
      if (wsRef.current) {
        wsRef.current.send(JSON.stringify({ type: 'cancel' }));
        wsRef.current.close();
        wsRef.current = null;
      }
      if (recording) {
        await stopRecording();
      }
      setIsProcessing(false);
      setIsListening(false);
      Speech.stop();
      return;
    }

    try {
      setIsProcessing(true);
      
      // Get user data for user_id
      const userData = await getUserData();
      const userId = userData?.id || 1;

      const base = resolveBaseUrl();
      const wsBase = convertWebSocketUrl(base);
      const wsUrl = `${wsBase}/ws/add_item/en-IN`;

      // Create WebSocket connection with timeout
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;
      
      // Set connection timeout (10 seconds)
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
        }
      }, 10000);

      ws.onopen = async () => {
        clearTimeout(connectionTimeout);
        // Send initial message with user_id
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
        console.error('WebSocket error:', error);
        console.error('WebSocket URL attempted:', wsUrl);
        console.error('Platform:', Platform.OS);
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
        if (recording) {
          stopRecording();
        }
      };

      ws.onclose = (event) => {
        clearTimeout(connectionTimeout);
        
        // Only show error if it wasn't a clean close (user initiated)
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
      if (recording) {
        await stopRecording();
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity 
        style={[
          styles.micButton, 
          isProcessing && styles.micButtonActive,
          isRecording && styles.micButtonRecording
        ]} 
        onPress={onPress}
        onLongPress={async () => {
          // Long press to manually send audio if recording
          if (isListening && recording) {
            await sendAudioToServer();
          }
        }}
      >
        <Icon 
          name={isProcessing ? (isRecording ? "microphone" : "stop-circle") : "microphone"} 
          size={28} 
          color={isProcessing ? "#c6040a" : "#0079C0"} 
        />
      </TouchableOpacity>
      {isProcessing && (
        <View style={styles.statusIndicator}>
          <Text style={styles.statusText}>
            {isRecording ? 'Listening...' : currentStep ? `Waiting for ${currentStep}...` : 'Processing...'}
          </Text>
        </View>
      )}
    </View>
  );
};

export default MicFloatingButton;

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 110,
    right: 25,
    zIndex: 1000,
    alignItems: 'center',
  },
  micButton: {
    backgroundColor: '#E0F3FF',
    width: 55,
    height: 55,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#B6E0FA',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 6,
  },
  micButtonActive: {
    backgroundColor: '#FFF5F5',
    borderColor: '#c6040a',
  },
  micButtonRecording: {
    backgroundColor: '#FFE5E5',
    borderColor: '#c6040a',
  },
  statusIndicator: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
});
