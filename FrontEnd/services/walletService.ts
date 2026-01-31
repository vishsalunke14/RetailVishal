import api, { walletApi } from './api';

// Business Wallet Types
export interface BusinessWalletDTO {
  id: number;
  userId: number;
  currentBalance: number;
  amount: number;
  loanPaidAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessWalletResponse {
  wallet?: BusinessWalletDTO;
  message?: string;
}

export interface AutoPayDTO {
  id: number;
  userId: number;
  topUpAmount: number;
  triggerAmount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessWalletHistoryDTO {
  id: number;
  userId: number;
  invoiceNumber: string | null;
  date: string;
  time: string;
  commissionAmount: number;
  totalAmountOfSale: number;
  transactionType: string;
  createdAt: string;
}

// Credit Request Types (mapped from backend LoanResponse)
export interface CreditRequestDTO {
  id: number;
  loanId?: number;
  requestNumber?: string;
  userId: number;
  amount: number;
  requestedAmount?: number;
  approvedAmount?: number | null;
  currentLoanAmount?: number;
  status: string;
  isAccepted?: boolean;
  remarks: string | null;
  message?: string | null;
  createdAt: string;
  updatedAt?: string;
  tenureMonths?: number;
  adminMessage?: string | null; // Admin notes for approved loans
  rejectionReason?: string | null; // Rejection reason for rejected loans
  approvedAt?: string | null; // Approval date
}

export interface CreditWalletDTO {
  id: number;
  userId: number;
  currentBalance: number;
  createdAt: string;
  updatedAt: string;
}

// Business Wallet API Functions
export async function getBusinessWallet(): Promise<BusinessWalletDTO | BusinessWalletResponse> {
  try {
    const res = await api.get<BusinessWalletDTO | BusinessWalletResponse>(`/api/v1/business-wallet`);
    return res.data;
  } catch (error: any) {
    console.error('[getBusinessWallet] Error:', error);
    throw error;
  }
}

export async function getNewWalletBalance(): Promise<number> {
  try {
    console.log('[getNewWalletBalance] Calling /wallet/balance');
    const res = await walletApi.get<any>(`/wallet/balance`);
    console.log('[getNewWalletBalance] Response:', res.status, res.data);

    // Safely extract balance
    let balance = 0;
    if (typeof res.data === 'number') {
      balance = res.data;
    } else if (res.data && typeof res.data === 'object') {
      // Check for common property names
      balance = res.data.balance || res.data.currentBalance || res.data.amount || 0;
    } else if (typeof res.data === 'string') {
      balance = parseFloat(res.data) || 0;
    }

    return balance;
  } catch (error: any) {
    console.error('[getNewWalletBalance] Error from 8082:', error);

    // Fallback: Try Main API (9090)
    try {
      console.log('[getNewWalletBalance] Retrying on Main API (9090)');
      const fallbackRes = await api.get<any>(`/api/v1/wallet/balance`); // Or /wallet/balance
      console.log('[getNewWalletBalance] Main API Response:', fallbackRes.status, fallbackRes.data);

      let balance = 0;
      if (typeof fallbackRes.data === 'number') {
        balance = fallbackRes.data;
      } else if (fallbackRes.data && typeof fallbackRes.data === 'object') {
        balance = fallbackRes.data.balance || fallbackRes.data.currentBalance || fallbackRes.data.amount || 0;
      } else if (typeof fallbackRes.data === 'string') {
        balance = parseFloat(fallbackRes.data) || 0;
      }
      return balance;
    } catch (fallbackError) {
      console.error('[getNewWalletBalance] Fallback failed:', fallbackError);
      throw error; // Throw original error if both fail
    }
  }
}


export async function setLoanBalance(selectedAmount: number): Promise<BusinessWalletDTO> {
  try {
    const res = await api.put<BusinessWalletDTO>(`/api/v1/business-wallet/update-balance`, {
      selectedAmount,
    });
    return res.data;
  } catch (error: any) {
    console.error('[setLoanBalance] Error:', error);
    throw error;
  }
}

export async function payLoanAmount(loanAmount: number): Promise<BusinessWalletDTO | BusinessWalletResponse> {
  try {
    const res = await api.post<BusinessWalletDTO | BusinessWalletResponse>(
      `/api/v1/business-wallet/pay-loan`,
      { loanAmount }
    );
    return res.data;
  } catch (error: any) {
    console.error('[payLoanAmount] Error:', error);
    throw error;
  }
}

export async function getWalletHistory(): Promise<BusinessWalletHistoryDTO[]> {
  try {
    const res = await api.get<BusinessWalletHistoryDTO[]>(`/api/v1/business-wallet/history`);
    return res.data;
  } catch (error: any) {
    console.error('[getWalletHistory] Error:', error);
    throw error;
  }
}


// AutoPay API Functions
export async function createOrUpdateAutoPay(
  topUpAmount: number,
  triggerAmount: number
): Promise<AutoPayDTO> {
  try {
    const res = await api.post<AutoPayDTO>(`/api/v1/business-wallet/autopay`, {
      topUpAmount,
      triggerAmount,
    });
    return res.data;
  } catch (error: any) {
    console.error('[createOrUpdateAutoPay] Error:', error);
    throw error;
  }
}

export async function getAutoPay(): Promise<AutoPayDTO | null> {
  try {
    const res = await api.get<AutoPayDTO>(`/api/v1/business-wallet/autopay`);
    return res.data;
  } catch (error: any) {
    if (error.response?.status === 404) {
      return null;
    }
    console.error('[getAutoPay] Error:', error);
    throw error;
  }
}


export async function deleteAutoPay(): Promise<void> {
  try {
    await api.delete(`/api/v1/business-wallet/autopay`);
  } catch (error: any) {
    console.error('[deleteAutoPay] Error:', error);
    throw error;
  }
}

// Wallet Topup Functions
export interface PayUParams {
  key: string;
  txnid: string;
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  udf1: string;
  surl: string;
  furl: string;
  hash: string;
  paymentUrl?: string;
  phone?: string;
  lastname?: string;
  address1?: string;
  city?: string;
  state?: string;
  country?: string;
  zipcode?: string;
}

/**
 * Maps backend PaymentInitResponse (txnId, productInfo) to PayU form fields (txnid, productinfo).
 */
function normalizePayUResponse(raw: unknown): PayUParams {
  const r = (raw as any)?.payuParams ?? (raw as any)?.data ?? (raw as any);
  if (!r) throw new Error('Invalid payment response');
  return {
    key: r.key ?? '',
    txnid: r.txnId ?? r.txnid ?? '',
    amount: String(r.amount ?? 0),
    productinfo: r.productInfo ?? r.productinfo ?? 'WALLET_TOPUP',
    firstname: r.firstname ?? 'User',
    email: r.email ?? 'user@example.com',
    udf1: r.udf1 ?? '',
    // Dynamically use the active Base URL (handles 192.168.x.x, 10.0.2.2, localhost automatically)
    surl: `${(walletApi.defaults.baseURL || 'http://localhost:8082').replace(/\/$/, '')}/payu/success`,
    furl: `${(walletApi.defaults.baseURL || 'http://localhost:8082').replace(/\/$/, '')}/payu/failure`,
    hash: r.hash ?? '',
    paymentUrl: r.paymentUrl,
    phone: r.phone ?? '9999999999',
  };
}

/**
 * Initiates wallet top-up. Uses POST /api/wallet/topup/custom?amount=...
 * Backend returns PaymentInitResponse; we normalize to PayUParams for the PayU form.
 */
export async function initiateWalletTopup(
  amount: number,
  purpose: string,
  userId?: number,
  email?: string,
  firstname?: string
): Promise<PayUParams> {
  try {
    // Try Wallet Service (8082) for initiation
    // Uses PaymentController.java endpoint: /payments/initiate(POST body)
    if (!userId) {
      // Fallback if userId not provided (should be provided by component)
      throw new Error("User ID is required for wallet top-up");
    }

    const res = await walletApi.post(`/payments/initiate`, {
      userId,
      amount,
      email: email || 'user@example.com',
      firstname: firstname || 'User',
      purpose // Not used by backend but safe to add if needed later? No, strict body check usually.
    });

    // The response is PaymentInitResponse directly, not wrapped in {data: ...}
    // But normalizePayUResponse handles that.
    return normalizePayUResponse(res.data);
  } catch (error: any) {
    console.error('[initiateWalletTopup] Error:', error);
    throw error;
  }
}

/**
 * Verifies PayU success callback by sending form data to the backend.
 */
export async function verifyPayUSuccess(data: Record<string, any>): Promise<any> {
  try {
    const params = new URLSearchParams();
    Object.keys(data).forEach(key => {
      if (data[key] !== null && data[key] !== undefined) {
        params.append(key, String(data[key]));
      }
    });

    console.log('[verifyPayUSuccess] Verifying payment on Wallet Service (8082)...');

    const res = await walletApi.post('/payu/success', params.toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
    return res.data;
  } catch (error: any) {
    console.error('[verifyPayUSuccess] Error:', error);
    throw error;
  }
}

/**
 * Handle PayU failure callback
 */
export async function verifyPayUFailure(data: Record<string, any>): Promise<any> {
  try {
    const params = new URLSearchParams();
    Object.keys(data).forEach(key => {
      if (data[key] !== null && data[key] !== undefined) {
        params.append(key, String(data[key]));
      }
    });

    console.log('[verifyPayUFailure] Verifying failure on Wallet Service (8082)...');

    const res = await walletApi.post('/payu/failure', params.toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
    return res.data;
  } catch (error: any) {
    console.error('[verifyPayUFailure] Error:', error);
    throw error;
  }
}

// Credit Request API Functions (uses walletApi - port 8082)
export async function createLoanRequest(
  requestedAmount: number,
  tenureMonths: number = 3,
  message?: string
): Promise<CreditRequestDTO> {
  try {
    const res = await walletApi.post<any>(`/credit-loan/request`, {
      amount: requestedAmount,
      tenureMonths,
      message,
    });
    return { ...res.data, id: res.data.loanId };
  } catch (error: any) {
    console.error('[createLoanRequest] Error:', error);
    throw error;
  }
}

export async function getLoanRequests(userId: number): Promise<CreditRequestDTO[]> {
  try {
    const res = await walletApi.get<any[]>(`/credit-loan/user/${userId}`);
    return res.data.map(item => ({
      ...item,
      id: item.loanId,
      remarks: item.adminMessage || item.rejectionReason || null, // Map admin notes
      message: item.userMessage || null,
      // Preserve backend fields for frontend access
      adminMessage: item.adminMessage || null,
      rejectionReason: item.rejectionReason || null
    }));
  } catch (error: any) {
    console.error('[getLoanRequests] Error:', error);
    throw error;
  }
}

export async function acceptLoanRequest(
  requestId: number,
  approvedAmount?: number,
  message?: string
): Promise<CreditRequestDTO> {
  try {
    const res = await walletApi.post<any>(
      `/credit-loan/admin/${requestId}/approve`,
      { approvedAmount, message }
    );
    return { ...res.data, id: res.data.loanId };
  } catch (error: any) {
    console.error('[acceptLoanRequest] Error:', error);
    throw error;
  }
}

export async function rejectLoanRequest(
  requestId: number,
  reason?: string
): Promise<CreditRequestDTO> {
  try {
    const res = await walletApi.post<any>(
      `/credit-loan/admin/${requestId}/reject`,
      { reason: reason || 'No reason provided' }
    );
    return { ...res.data, id: res.data.loanId };
  } catch (error: any) {
    console.error('[rejectLoanRequest] Error:', error);
    throw error;
  }
}

// Note: getCreditWallet endpoint may need to be verified with the backend
// Currently not available in wallet-service CreditLoanController
export async function getCreditWallet(): Promise<CreditWalletDTO> {
  try {
    // This endpoint may need to be added to the wallet-service
    const res = await walletApi.get<CreditWalletDTO>(`/credit-loan/wallet`);
    return res.data;
  } catch (error: any) {
    console.error('[getCreditWallet] Error:', error);
    throw error;
  }
}

