/**
 * Debug utility to test wallet service authentication
 * This helps identify why the wallet service is rejecting valid tokens
 */
import { walletApi } from './api';
import { getToken } from '../utils/auth';
import { decodeToken } from '../utils/tokenUtils';

export const testWalletServiceAuth = async () => {
  try {
    const token = await getToken();
    if (!token) {
      return { success: false, error: 'No token found' };
    }

    const decoded = decodeToken(token);
    if (!decoded) {
      return { success: false, error: 'Failed to decode token' };
    }

    console.log('🔍 Testing Wallet Service Authentication');
    console.log('Token Info:', {
      hasUserId: !!decoded.userId,
      userId: decoded.userId,
      hasRole: !!decoded.role,
      role: decoded.role,
      exp: decoded.exp,
      expired: Date.now() >= decoded.exp * 1000,
    });

    // Try to make a simple request to see what error we get
    try {
      const response = await walletApi.get('/credit-loan/wallet');
      return { success: true, data: response.data };
    } catch (error: any) {
      console.error('Wallet service error:', error);
      return {
        success: false,
        error: error.response?.data || error.message,
        status: error.response?.status,
        headers: error.response?.headers,
      };
    }
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};
