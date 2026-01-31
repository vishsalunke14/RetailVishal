import api from './api';

export const sendAadhaarOtp = async (aadhaarNumber: string) => {
    try {
        const response = await api.post('/api/kyc/aadhaar/otp', { aadhaarNumber });
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'Failed to send OTP' };
    }
};

export const verifyAadhaarOtp = async (requestId: string, otp: string) => {
    try {
        const response = await api.post('/api/kyc/aadhaar/verify', { requestId, otp });
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'OTP verification failed' };
    }
};

export const verifyBank = async (bankAccountNumber: string, ifscCode: string) => {
    try {
        const response = await api.post('/api/kyc/bank/verify', { bankAccountNumber, ifscCode });
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'Bank verification failed' };
    }
};

export const submitFinalKyc = async () => {
    try {
        const response = await api.post('/api/kyc/submit');
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'Final submission failed' };
    }
};
