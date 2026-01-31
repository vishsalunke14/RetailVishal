import axios from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { getToken, clearToken } from '../utils/auth';
import { decodeToken } from '../utils/tokenUtils';
import { router } from 'expo-router';

// 🧩 Resolve API Base URL
const envBase = (process.env.EXPO_PUBLIC_API_BASE_URL || '').trim();
const configBase = Constants.expoConfig?.extra?.apiBaseUrl as unknown;

function getDefaultBaseUrl(port: number = 9090) {
  // Check if running in development mode
  const isDev = process.env.EXPO_PUBLIC_ENV === 'development' ||
    process.env.NODE_ENV === 'development' ||
    __DEV__;

  // Development defaults with platform detection
  if (isDev) {
    if (Platform.OS === 'android') {
      // Android emulator: use 10.0.2.2
      // Physical device: get IP from Expo debuggerHost
      const debuggerHost = Constants.manifest?.debuggerHost || Constants.expoConfig?.hostUri;
      if (debuggerHost) {
        const ip = debuggerHost.split(':')[0];
        return `http://${ip}:${port}`;
      }
      return `http://192.168.1.7:${port}`; // Physical device IP
    } else if (Platform.OS === 'ios') {
      // iOS simulator uses localhost, physical device needs IP
      const debuggerHost = Constants.manifest?.debuggerHost || Constants.expoConfig?.hostUri;
      if (debuggerHost) {
        const ip = debuggerHost.split(':')[0];
        return `http://${ip}:${port}`;
      }
      return `http://localhost:${port}`; // iOS simulator default
    } else {
      // Web platform
      return `http://localhost:${port}`;
    }
  }

  // Production default
  return 'https://api.retailbilling.ltd';
}

// Get wallet service base URL (port 8082)
function getWalletBaseUrl(): string {
  const isDev = process.env.EXPO_PUBLIC_ENV === 'development' ||
    process.env.NODE_ENV === 'development' ||
    __DEV__;

  if (isDev) {
    return getDefaultBaseUrl(8082);
  }

  // Production wallet service URL
  return 'https://wallet.retailbilling.ltd';
}

function resolveBaseUrl(): string {
  if (envBase) {
    // If env var is set, use it but handle platform-specific cases
    const url = envBase.trim();

    // If it's localhost and we're on Android/iOS, replace with appropriate address
    const isDev = process.env.EXPO_PUBLIC_ENV === 'development' ||
      process.env.NODE_ENV === 'development' ||
      __DEV__;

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

  if (typeof configBase === 'string' && configBase.trim()) {
    const url = configBase.trim();
    if (Platform.OS === 'web' && url.includes('10.0.2.2')) {
      return 'https://api.retailbilling.ltd';
    }
    return url;
  }

  if (configBase && typeof configBase === 'object') {
    const platformUrl = (configBase as any)[Platform.OS] || (configBase as any).default;
    if (typeof platformUrl === 'string' && platformUrl.trim()) return platformUrl.trim();
  }

  return getDefaultBaseUrl();
}

const baseURL = resolveBaseUrl();
const walletBaseURL = getWalletBaseUrl();
console.log('API base URL =>', baseURL);
console.log('Wallet API base URL =>', walletBaseURL);

// 🧠 Create axios instance for main backend (port 9090)
const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// 💰 Create axios instance for wallet service (port 8082)
const walletApi = axios.create({
  baseURL: walletBaseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// 🛡️ Shared interceptor setup function
const setupInterceptors = (axiosInstance: typeof api, serviceName: string) => {
  axiosInstance.interceptors.request.use(
    async (config) => {
      try {
        const token = await getToken();
        console.log(`🔐 [${serviceName} Interceptor] Request:`, config.method?.toUpperCase(), config.url);
        console.log(`🔐 [${serviceName} Interceptor] Auth attached? =>`, !!token);
        console.log(`🔐 [${serviceName} Interceptor] Full URL:`, `${config.baseURL}${config.url}`);
        if (token) {
          config.headers = config.headers ?? {};
          // Ensure token doesn't have "Bearer " prefix already
          const cleanToken = token.startsWith('Bearer ') ? token.substring(7) : token;
          config.headers.Authorization = `Bearer ${cleanToken}`;

          // For wallet service, log token details for debugging
          if (serviceName === 'WalletAPI') {
            try {
              const decoded = decodeToken(cleanToken);
              if (decoded) {
                console.log(`🔐 [${serviceName} Interceptor] Token details:`, {
                  hasUserId: !!decoded.userId,
                  userId: decoded.userId,
                  hasRole: !!decoded.role,
                  role: decoded.role,
                  exp: decoded.exp,
                  expired: decoded.exp ? Date.now() >= decoded.exp * 1000 : 'unknown'
                });
              } else {
                console.warn(`⚠️ [${serviceName} Interceptor] Could not decode token for debugging`);
              }
            } catch (e) {
              console.warn(`⚠️ [${serviceName} Interceptor] Error decoding token for debugging:`, e);
            }
          }

          console.log(`🔐 [${serviceName} Interceptor] Token added to headers (length: ${cleanToken.length})`);
        } else {
          console.warn(`⚠️ [${serviceName} Interceptor] No JWT token found — request may be unauthorized.`);
        }
      } catch (err) {
        console.error(`❌ [${serviceName} Interceptor] Error reading token:`, err);
      }
      return config;
    },
    (error) => {
      console.error(`❌ [${serviceName} Interceptor] Request interceptor error:`, error);
      return Promise.reject(error);
    }
  );

  axiosInstance.interceptors.response.use(
    (response) => {
      console.log(`✅ [${serviceName} Interceptor] Response received:`, {
        status: response.status,
        statusText: response.statusText,
        url: response.config.url,
        method: response.config.method,
      });
      return response;
    },
    async (error) => {
      console.error(`❌ [${serviceName} Interceptor] Response error:`, {
        status: error.response?.status,
        statusText: error.response?.statusText,
        url: error.config?.url,
        method: error.config?.method,
        data: error.response?.data,
        message: error.message,
        authHeader: error.config?.headers?.Authorization ? 'Present' : 'Missing',
      });

      if (error.response?.status === 401) {
        console.warn('🔒 Unauthorized — JWT expired or invalid.');
        console.warn('🔒 Token being used:', error.config?.headers?.Authorization ? 'Present (length: ' + error.config.headers.Authorization.length + ')' : 'Missing');

        // For wallet service, if we get 401, the token might not be valid for that service
        // Log additional info for debugging
        if (serviceName === 'WalletAPI') {
          console.error('🔒 Wallet Service 401 Error - Detailed Debug Info:');
          console.error('   Request URL:', error.config?.url);
          console.error('   Request Method:', error.config?.method);
          console.error('   Request Headers:', JSON.stringify(error.config?.headers, null, 2));
          console.error('   Response Status:', error.response?.status);
          console.error('   Response Data:', JSON.stringify(error.response?.data, null, 2));
          console.error('   Response Headers:', JSON.stringify(error.response?.headers, null, 2));
          console.error('   Possible causes:');
          console.error('   1. JWT token is expired');
          console.error('   2. JWT secret mismatch between services');
          console.error('   3. Token format issue');
          console.error('   4. User ID extraction failed in wallet service');
          console.error('   5. Token signature validation failed');

          // Try to decode the token to see what's in it
          const authHeader = error.config?.headers?.Authorization;
          if (authHeader && authHeader.startsWith('Bearer ')) {
            const token = authHeader.substring(7);
            try {
              const decoded = decodeToken(token);
              if (decoded) {
                console.error('   Token Payload:', JSON.stringify(decoded, null, 2));
                console.error('   Token has userId:', !!decoded.userId);
                console.error('   Token has role:', !!decoded.role);
                if (decoded.exp) {
                  console.error('   Token expiration:', new Date(decoded.exp * 1000).toISOString());
                  console.error('   Token is expired:', Date.now() >= decoded.exp * 1000);
                }
              }
            } catch (e) {
              // Silently fail - this is just for debugging
              console.error('   Could not decode token:', e);
            }
          }
        }
        // Auto-logout: Clear token and redirect to login
        console.warn('🔒 Logging out due to 401 Unauthorized');
        await clearToken();
        // Use setImmediate or setTimeout to ensure we are off the current stack if needed, though usually safe
        setTimeout(() => {
          router.replace('/Authentication/LogIn');
        }, 100);
      } else if (error.response?.status === 403) {
        console.warn('🚫 Forbidden — Access denied. Token may be expired or user lacks permissions.');
      }
      return Promise.reject(error);
    }
  );
};

// Setup interceptors for both API instances
setupInterceptors(api, 'API');
setupInterceptors(walletApi, 'WalletAPI');

export { walletApi };
export default api;

