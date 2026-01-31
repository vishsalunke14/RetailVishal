import api from "./api";

// 1. Define Interfaces 
export interface DayBookItem {
  title: string;
  paymentType: 'PAYMENT IN' | 'PAYMENT OUT' | 'SALE RETURN' | 'DELIVERY RETURN' | string;
  moneyIn: number | null;
  moneyOut: number | null;
  time?: string;
}

// 2. Response Interface
export interface DayBookResponse {
  totalAmount: number;
  moneyIn: number;
  moneyOut: number;
  dayBookItemsList: DayBookItem[];
}

// 3. Service Object
export const DayBookService = {
  
  /**
   * Fetches the Day Book data for a specific date using the shared Axios instance.
   * @param date - Date string (e.g. '2025-12-02')
   */
  getDayBookByDate: async (date: string): Promise<DayBookResponse> => {
    try {
      // Axios automatically joins this path with the baseURL defined in your 'api' instance
      // Assuming baseURL includes '/api/v1', otherwise add it here.
      const response = await api.get<DayBookResponse>(`/api/v1/home-page-show-all/day-book/${date}`);
      
      // Axios automatically parses JSON, so we just return .data
      return response.data;
      
    } catch (error) {
      // You can either handle specific errors here or let the global interceptor handle them
      console.error("DayBookService Error:", error);
      throw error;
    }
  }
};