import api from "@/services/api";

export interface DetailedReportDto {
  invoiceNo: string;
  date: string;
  customerName: string;
  customerPhoneNumber: string;
  customerEmail: string;
  customerBalance: number;
  totalAmount: number;
  receivedAmount: number;
  dueBalance: number;
  paymentType: string;
  supplyState: string;
  description: string;
  itemsDtoList: ReportItemsDto[];
}

export interface ReportItemsDto {
  itemName: string;
  quantity: number;
  perItemPrice: number;
  tax: number;
  discount: number;
}

// ==================== NEW REPORT TYPES ====================

export interface AgingReportDTO {
  partyName: string;
  partyType: string;
  totalOutstanding: number;
  notDue: number;
  days31to60: number;
  days61to90: number;
  days91to120: number;
  over120Days: number;
  lastTransactionDate: string;
  invoiceCount: number;
}

export interface StockValuationReportDTO {
  itemId: number;
  itemName: string;
  itemCode: string;
  category: string;
  currentStock: number;
  purchasePrice: number;
  salePrice: number;
  stockValue: number;
  potentialSaleValue: number;
  profitMargin: number;
  unit: string;
}

export interface ItemMovementReportDTO {
  itemId: number;
  itemName: string;
  itemCode: string;
  openingStock: number;
  purchases: number;
  sales: number;
  returns: number;
  closingStock: number;
  purchaseValue: number;
  saleValue: number;
  profit: number;
  reportDate: string;
}

export interface CustomerWiseSalesReportDTO {
  customerId: number;
  customerName: string;
  phone: string;
  email: string;
  transactionCount: number;
  totalSales: number;
  totalReceived: number;
  outstandingBalance: number;
  firstTransactionDate: string;
  lastTransactionDate: string;
  averageTransactionValue: number;
}

export interface SupplierWisePurchaseReportDTO {
  supplierId: number;
  supplierName: string;
  phone: string;
  email: string;
  transactionCount: number;
  totalPurchases: number;
  totalPaid: number;
  outstandingBalance: number;
  firstTransactionDate: string;
  lastTransactionDate: string;
  averageTransactionValue: number;
}

export interface TaxReportDTO {
  taxType: string;
  taxRate: number;
  taxableAmount: number;
  taxAmount: number;
  transactionCount: number;
  totalAmount: number;
}

export interface CommissionReportDTO {
  invoiceId: number;
  invoiceNumber: string;
  invoiceDate: string;
  invoiceAmount: number;
  commissionRate: number;
  commissionAmount: number;
  customerName: string;
  isPaid: boolean;
}

export interface ExpenseCategoryReportDTO {
  categoryName: string;
  expenseCount: number;
  totalAmount: number;
  cashAmount: number;
  chequeAmount: number;
  averageAmount: number;
  percentageOfTotal: number;
}

export interface PaymentModeReportDTO {
  paymentMode: string;
  transactionCount: number;
  totalAmount: number;
  percentageOfTotal: number;
}

export interface CreditPeriodAnalysisDTO {
  partyName: string;
  partyType: string;
  invoiceDate: string;
  dueDate: string;
  daysOverdue: number;
  invoiceAmount: number;
  outstandingAmount: number;
  status: string;
}

export interface TopSellingItemsReportDTO {
  itemId: number;
  itemName: string;
  itemCode: string;
  totalQuantitySold: number;
  totalSaleValue: number;
  averageSalePrice: number;
  transactionCount: number;
  profitMargin: number;
  rank: number;
}

export interface SlowMovingItemsReportDTO {
  itemId: number;
  itemName: string;
  itemCode: string;
  currentStock: number;
  quantitySold: number;
  stockValue: number;
  lastSaleDate: string;
  daysSinceLastSale: number;
  status: string;
}

export interface StockSummaryByCategoryDTO {
  categoryName: string;
  itemCount: number;
  totalStock: number;
  totalStockValue: number;
  averageStockValue: number;
  lowStockItems: number;
  outOfStockItems: number;
}

export interface SalesComparisonReportDTO {
  period: string;
  transactionCount: number;
  totalSales: number;
  totalReceived: number;
  outstanding: number;
  growthPercentage: number;
  averageTransactionValue: number;
}

export interface MarginAnalysisReportDTO {
  itemId: number;
  itemName: string;
  itemCode: string;
  purchasePrice: number;
  salePrice: number;
  marginAmount: number;
  marginPercentage: number;
  quantitySold: number;
  totalMargin: number;
  category: string;
}

// ==================== API FUNCTIONS ====================

export async function getReportDetails(id: number) {
    try {
        console.log("[getReportDetails] Request payload:", id)
        const res = await api.get<DetailedReportDto>(`/api/v1/reports/${id}`);
        console.log("[getReportDetails] Success:", res.status);
        return res.data;
    } catch (err: any) {
        const status = err?.response?.status;
        const data = err?.response?.data;
        const url = err?.config?.url;
        console.error('[getReportDetails] GET failed', {url, status, data});
        throw err;
    }
}

export async function getAgingReport(partyType?: string): Promise<AgingReportDTO[]> {
    try {
        const params = partyType ? `?partyType=${partyType}` : '';
        const res = await api.get<AgingReportDTO[]>(`/api/v1/reports/aging${params}`);
        return res.data;
    } catch (err: any) {
        console.error('[getAgingReport] GET failed', err);
        throw err;
    }
}

export async function getStockValuationReport(): Promise<StockValuationReportDTO[]> {
    try {
        const res = await api.get<StockValuationReportDTO[]>(`/api/v1/reports/stock-valuation`);
        return res.data;
    } catch (err: any) {
        console.error('[getStockValuationReport] GET failed', err);
        throw err;
    }
}

export async function getItemMovementReport(startDate?: string, endDate?: string): Promise<ItemMovementReportDTO[]> {
    try {
        const params = new URLSearchParams();
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        const queryString = params.toString();
        const res = await api.get<ItemMovementReportDTO[]>(`/api/v1/reports/item-movement${queryString ? '?' + queryString : ''}`);
        return res.data;
    } catch (err: any) {
        console.error('[getItemMovementReport] GET failed', err);
        throw err;
    }
}

export async function getCustomerWiseSalesReport(startDate?: string, endDate?: string): Promise<CustomerWiseSalesReportDTO[]> {
    try {
        const params = new URLSearchParams();
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        const queryString = params.toString();
        const res = await api.get<CustomerWiseSalesReportDTO[]>(`/api/v1/reports/customer-wise-sales${queryString ? '?' + queryString : ''}`);
        return res.data;
    } catch (err: any) {
        console.error('[getCustomerWiseSalesReport] GET failed', err);
        throw err;
    }
}

export async function getSupplierWisePurchaseReport(startDate?: string, endDate?: string): Promise<SupplierWisePurchaseReportDTO[]> {
    try {
        const params = new URLSearchParams();
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        const queryString = params.toString();
        const res = await api.get<SupplierWisePurchaseReportDTO[]>(`/api/v1/reports/supplier-wise-purchase${queryString ? '?' + queryString : ''}`);
        return res.data;
    } catch (err: any) {
        console.error('[getSupplierWisePurchaseReport] GET failed', err);
        throw err;
    }
}

export async function getTaxReport(startDate?: string, endDate?: string): Promise<TaxReportDTO[]> {
    try {
        const params = new URLSearchParams();
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        const queryString = params.toString();
        const res = await api.get<TaxReportDTO[]>(`/api/v1/reports/tax${queryString ? '?' + queryString : ''}`);
        return res.data;
    } catch (err: any) {
        console.error('[getTaxReport] GET failed', err);
        throw err;
    }
}

export async function getCommissionReport(startDate?: string, endDate?: string): Promise<CommissionReportDTO[]> {
    try {
        const params = new URLSearchParams();
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        const queryString = params.toString();
        const res = await api.get<CommissionReportDTO[]>(`/api/v1/reports/commission${queryString ? '?' + queryString : ''}`);
        return res.data;
    } catch (err: any) {
        console.error('[getCommissionReport] GET failed', err);
        throw err;
    }
}

export async function getExpenseCategoryReport(startDate?: string, endDate?: string): Promise<ExpenseCategoryReportDTO[]> {
    try {
        const params = new URLSearchParams();
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        const queryString = params.toString();
        const res = await api.get<ExpenseCategoryReportDTO[]>(`/api/v1/reports/expense-category${queryString ? '?' + queryString : ''}`);
        return res.data;
    } catch (err: any) {
        console.error('[getExpenseCategoryReport] GET failed', err);
        throw err;
    }
}

export async function getPaymentModeReport(startDate?: string, endDate?: string): Promise<PaymentModeReportDTO[]> {
    try {
        const params = new URLSearchParams();
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        const queryString = params.toString();
        const res = await api.get<PaymentModeReportDTO[]>(`/api/v1/reports/payment-mode${queryString ? '?' + queryString : ''}`);
        return res.data;
    } catch (err: any) {
        console.error('[getPaymentModeReport] GET failed', err);
        throw err;
    }
}

export async function getCreditPeriodAnalysis(): Promise<CreditPeriodAnalysisDTO[]> {
    try {
        const res = await api.get<CreditPeriodAnalysisDTO[]>(`/api/v1/reports/credit-period`);
        return res.data;
    } catch (err: any) {
        console.error('[getCreditPeriodAnalysis] GET failed', err);
        throw err;
    }
}

export async function getTopSellingItemsReport(startDate?: string, endDate?: string, limit?: number): Promise<TopSellingItemsReportDTO[]> {
    try {
        const params = new URLSearchParams();
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        if (limit) params.append('limit', limit.toString());
        const queryString = params.toString();
        const res = await api.get<TopSellingItemsReportDTO[]>(`/api/v1/reports/top-selling-items${queryString ? '?' + queryString : ''}`);
        return res.data;
    } catch (err: any) {
        console.error('[getTopSellingItemsReport] GET failed', err);
        throw err;
    }
}

export async function getSlowMovingItemsReport(startDate?: string, endDate?: string): Promise<SlowMovingItemsReportDTO[]> {
    try {
        const params = new URLSearchParams();
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        const queryString = params.toString();
        const res = await api.get<SlowMovingItemsReportDTO[]>(`/api/v1/reports/slow-moving-items${queryString ? '?' + queryString : ''}`);
        return res.data;
    } catch (err: any) {
        console.error('[getSlowMovingItemsReport] GET failed', err);
        throw err;
    }
}

export async function getStockSummaryByCategory(): Promise<StockSummaryByCategoryDTO[]> {
    try {
        const res = await api.get<StockSummaryByCategoryDTO[]>(`/api/v1/reports/stock-summary-by-category`);
        return res.data;
    } catch (err: any) {
        console.error('[getStockSummaryByCategory] GET failed', err);
        throw err;
    }
}

export async function getSalesComparisonReport(periods?: string[]): Promise<SalesComparisonReportDTO[]> {
    try {
        const params = new URLSearchParams();
        if (periods && periods.length > 0) {
            periods.forEach(p => params.append('periods', p));
        }
        const queryString = params.toString();
        const res = await api.get<SalesComparisonReportDTO[]>(`/api/v1/reports/sales-comparison${queryString ? '?' + queryString : ''}`);
        return res.data;
    } catch (err: any) {
        console.error('[getSalesComparisonReport] GET failed', err);
        throw err;
    }
}

export async function getMarginAnalysisReport(startDate?: string, endDate?: string): Promise<MarginAnalysisReportDTO[]> {
    try {
        const params = new URLSearchParams();
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        const queryString = params.toString();
        const res = await api.get<MarginAnalysisReportDTO[]>(`/api/v1/reports/margin-analysis${queryString ? '?' + queryString : ''}`);
        return res.data;
    } catch (err: any) {
        console.error('[getMarginAnalysisReport] GET failed', err);
        throw err;
    }
}

export async function deleteReport(id: number) {
  try {
      console.log("[deleteReport] Request payload:", id)
      const res = await api.delete<void>(`/api/v1/reports/${id}`);
      console.log("[deleteReport] Success:", res.status);
      return res.data;
  } catch (err: any) {
      const status = err?.response?.status;
      const data = err?.response?.data;
      const url = err?.config?.url;
      console.error('[deleteReport] DELETE failed', {url, status, data});
      throw err;
  }
}

export async function updateReport(id: number, payload: DetailedReportDto) {
    try {
        console.log("[updateReport] Request payload:", payload)
        const res = await api.patch<DetailedReportDto>(`/api/v1/reports/${id}`, payload);
        console.log("[updateReport] Success:", res.status);
        return res.data;
    } catch (err: any) {
        const status = err?.response?.status;
        const data = err?.response?.data;
        const url = err?.config?.url;
        console.error('[updateReport] PUT failed', {url, status, data});
        throw err;
    } 
}