import { Platform, Alert } from 'react-native';
import Constants from 'expo-constants';
import * as Speech from 'expo-speech';

export const resolveBaseUrl = (): string => {
  const envBase = (process.env.EXPO_PUBLIC_VOICE_API_BASE_URL || '').toString().trim();
  
  const isDev = process.env.EXPO_PUBLIC_ENV === 'development' || 
                process.env.NODE_ENV === 'development' ||
                __DEV__;
  
  if (envBase) {
    let url = envBase.replace(/\/$/, '');
    
    if (isDev && url.includes('localhost')) {
      if (Platform.OS === 'android') {
        const debuggerHost = Constants.manifest?.debuggerHost || Constants.expoConfig?.hostUri;
        if (debuggerHost) {
          const ip = debuggerHost.split(':')[0];
          return url.replace('localhost', ip);
        }
        return url.replace('localhost', '10.0.2.2');
      } else if (Platform.OS === 'ios') {
        const debuggerHost = Constants.manifest?.debuggerHost || Constants.expoConfig?.hostUri;
        if (debuggerHost) {
          const ip = debuggerHost.split(':')[0];
          return url.replace('localhost', ip);
        }
      }
    }
    return url;
  }
  
  if (isDev) {
    if (Platform.OS === 'android') {
      const debuggerHost = Constants.manifest?.debuggerHost || Constants.expoConfig?.hostUri;
      if (debuggerHost) {
        const ip = debuggerHost.split(':')[0];
        return `http://${ip}:8000`;
      }
      return 'http://10.0.2.2:8000';
    } else if (Platform.OS === 'ios') {
      const debuggerHost = Constants.manifest?.debuggerHost || Constants.expoConfig?.hostUri;
      if (debuggerHost) {
        const ip = debuggerHost.split(':')[0];
        return `http://${ip}:8000`;
      }
      return 'http://localhost:8000';
    }
    return 'http://localhost:8000';
  }
  
  return 'https://ai.retailbilling.ltd';
};

export const convertWebSocketUrl = (baseUrl: string): string => {
  let wsUrl = baseUrl.replace(/^http/, 'ws');
  
  if (Platform.OS === 'web' && wsUrl.includes('localhost')) {
    wsUrl = wsUrl.replace('localhost', '127.0.0.1');
  }
  
  return wsUrl;
};

export const speakText = (text: string, langCode: string = 'en-IN'): void => {
  if (!text) return;
  
  Speech.speak(text, {
    language: langCode,
    pitch: 1.0,
    rate: 1.0,
    onDone: () => {},
    onStopped: () => {},
    onError: (error: any) => {
      console.error('Speech error:', error);
    },
  });
};

