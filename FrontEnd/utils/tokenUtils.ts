import { getToken } from './auth';

/**
 * Base64 decode for React Native (atob is not available in React Native)
 * This is a polyfill that works in React Native environment
 */
const base64Decode = (str: string): string | null => {
  try {
    if (!str || typeof str !== 'string') {
      return null;
    }
    
    // Try using Buffer if available (Node.js/Expo environment)
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(str, 'base64').toString('utf-8');
    }
    
    // Try using atob if available (web environment)
    if (typeof atob !== 'undefined') {
      return atob(str);
    }
    
    // Manual base64 decoding for React Native
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
    let output = '';
    
    str = str.replace(/[^A-Za-z0-9\+\/\=]/g, '');
    
    for (let i = 0; i < str.length; i += 4) {
      const enc1 = chars.indexOf(str.charAt(i));
      const enc2 = chars.indexOf(str.charAt(i + 1));
      const enc3 = chars.indexOf(str.charAt(i + 2));
      const enc4 = chars.indexOf(str.charAt(i + 3));
      
      if (enc1 === -1 || enc2 === -1) {
        return null;
      }
      
      const chr1 = (enc1 << 2) | (enc2 >> 4);
      const chr2 = ((enc2 & 15) << 4) | (enc3 >> 2);
      const chr3 = ((enc3 & 3) << 6) | enc4;
      
      output += String.fromCharCode(chr1);
      
      if (enc3 !== 64 && enc3 !== -1) {
        output += String.fromCharCode(chr2);
      }
      if (enc4 !== 64 && enc4 !== -1) {
        output += String.fromCharCode(chr3);
      }
    }
    
    return output;
  } catch (error) {
    console.error('Error in base64Decode:', error);
    return null;
  }
};

/**
 * Decode JWT token without verification (just to see the payload)
 * This is safe to do on the frontend as we're not verifying the signature
 */
export const decodeToken = (token: string): any => {
  try {
    if (!token || typeof token !== 'string') {
      return null;
    }
    
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }
    
    const base64Url = parts[1];
    if (!base64Url) {
      return null;
    }
    
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    // Add padding if needed
    const paddedBase64 = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const decoded = base64Decode(paddedBase64);
    
    if (!decoded) {
      return null;
    }
    
    return JSON.parse(decoded);
  } catch (error) {
    console.error('Error decoding token:', error);
    return null;
  }
};

/**
 * Check if token is expired (without verification)
 */
export const isTokenExpired = (token: string): boolean => {
  const decoded = decodeToken(token);
  if (!decoded || !decoded.exp) {
    return true;
  }
  const expirationTime = decoded.exp * 1000; // Convert to milliseconds
  return Date.now() >= expirationTime;
};

/**
 * Get token info for debugging
 */
export const getTokenInfo = async () => {
  try {
    const token = await getToken();
    if (!token) {
      return { exists: false, error: 'No token found' };
    }

    const decoded = decodeToken(token);
    if (!decoded) {
      return { exists: true, error: 'Failed to decode token', tokenLength: token.length };
    }

    const expired = isTokenExpired(token);
    return {
      exists: true,
      tokenLength: token.length,
      decoded: {
        userId: decoded.userId,
        role: decoded.role,
        sub: decoded.sub,
        exp: decoded.exp,
        iat: decoded.iat,
        expirationDate: decoded.exp ? new Date(decoded.exp * 1000).toISOString() : null,
        issuedAt: decoded.iat ? new Date(decoded.iat * 1000).toISOString() : null,
      },
      expired,
      expiresIn: expired ? 0 : (decoded.exp ? Math.max(0, decoded.exp * 1000 - Date.now()) : 0),
    };
  } catch (error: any) {
    console.error('Error in getTokenInfo:', error);
    return { exists: false, error: error.message || 'Unknown error' };
  }
};
