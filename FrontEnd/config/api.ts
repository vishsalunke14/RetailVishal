// config/api.ts
// Centralized, platform-aware API base URL (kept outside app/ to avoid being treated as a route)
import { Platform } from 'react-native';
import Constants from 'expo-constants';

const isDev = process.env.EXPO_PUBLIC_ENV === 'development' ||
  process.env.NODE_ENV === 'development' ||
  __DEV__;

export const BASE_URL = (() => {
  try {
    // Check environment variable first
    const envBase = process.env.EXPO_PUBLIC_API_BASE_URL;
    if (envBase) {
      // If env var is set, use it but handle platform-specific cases
      const url = envBase.trim();
      console.log('[API Config] Env Base URL:', url);
      console.log('[API Config] isDev:', isDev);

      // If it's localhost and we're on Android/iOS, replace with appropriate address
      if (isDev && url.includes('localhost')) {
        if (Platform.OS === 'android') {
          const debuggerHost = Constants.manifest?.debuggerHost || Constants.expoConfig?.hostUri;
          console.log('[API Config] Android DebuggerHost:', debuggerHost);
          if (debuggerHost) {
            const ip = debuggerHost.split(':')[0];
            return url.replace('localhost', ip);
          }
          return url.replace('localhost', '10.0.2.2');
        } else if (Platform.OS === 'ios') {
          const debuggerHost = Constants.manifest?.debuggerHost || Constants.expoConfig?.hostUri;
          console.log('[API Config] iOS DebuggerHost:', debuggerHost);
          if (debuggerHost) {
            const ip = debuggerHost.split(':')[0];
            return url.replace('localhost', ip);
          }
        }
      }
      return url;
    }

    // Development defaults
    if (isDev) {
      // Handle platform-specific localhost addresses
      if (Platform.OS === 'android') {
        // Android emulator: use 10.0.2.2
        // Physical device: get IP from Expo debuggerHost
        const debuggerHost = Constants.manifest?.debuggerHost || Constants.expoConfig?.hostUri;
        if (debuggerHost) {
          const ip = debuggerHost.split(':')[0];
          return `http://${ip}:8080`;
        }
        return 'http://10.0.2.2:8080'; // Android emulator default
      } else if (Platform.OS === 'ios') {
        // iOS simulator uses localhost, physical device needs IP
        const debuggerHost = Constants.manifest?.debuggerHost || Constants.expoConfig?.hostUri;
        if (debuggerHost) {
          const ip = debuggerHost.split(':')[0];
          return `http://${ip}:8080`;
        }
        return 'http://localhost:8080'; // iOS simulator default
      } else {
        // Web platform
        return 'http://localhost:8080';
      }
    }

    // Production default
    return 'https://api.retailbilling.ltd';
  } catch (error) {
    console.error('[API Config] Error initializing BASE_URL:', error);
    return 'http://localhost:9090'; // Safe fallback
  }
})();

// Helper function for auth endpoints
export const getAuthApiBase = () => {
  return `${BASE_URL}/api/v1/auth`;
};

// Helper function for general API endpoints
export const getApiBase = () => {
  return BASE_URL;
};


