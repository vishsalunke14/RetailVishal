import api from './api';

// Interface mapping for AllTransactionsListDto
export interface AllTransactionsListDto {
  id: string;
  date: string; // LocalDate usually serializes to ISO string (YYYY-MM-DD)
  partyName: string;
  paymentMode: string;
  amount: number;
  balance: number;
}

// Interface mapping for AllTransactionsDto
export interface AllTransactionsDto {
  noOfTxns: number;
  totalAmount: number;
  balanceDue: number;
  transactions: AllTransactionsListDto[];
}

/**
 * Fetches transaction details for the home page within a specific date range.
 * Endpoint: /api/v1/home-page-show-all/all-transactions
 * Params: startDate, endDate (YYYY-MM-DD)
 */
export const getAllTransactions = async (startDate: string, endDate: string): Promise<AllTransactionsDto> => {
  try {
    const response = await api.get<AllTransactionsDto>('/api/v1/home-page-show-all/all-transactions', {
      params: {
        startDate,
        endDate
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching transactions:', error);
    throw error;
  }
};