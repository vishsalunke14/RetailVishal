import api from './api';

export type SaleTransactionItemPayload = {
  itemName: string;
  quantity: number;
  unit?: string;
  rate: number;
  amount: number;
  taxIncluded?: boolean;
};

type NullableDate = string | Date | undefined | null;

const toApiDate = (value: NullableDate): string | undefined => {
  if (!value) return undefined;
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  const trimmed = value.toString().trim();
  if (!trimmed) return undefined;
  if (trimmed.includes('-')) return trimmed;
  const [dd, mm, yyyy] = trimmed.split('/');
  if (!dd || !mm || !yyyy) return undefined;
  return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
};

export type CreateSaleOrderRequest = {
  userId: number;
  customerName?: string;
  phoneNumber?: string;
  customerBalance?: number;
  amount?: number;
  advanceAmount?: number;
  balanceDue?: number;
  paymentType?: string;
  stateOfSupply?: string;
  dueDate?: NullableDate;
  description?: string;
  refPrefix?: string;
  refNo?: string;
  date?: NullableDate;
  items?: SaleTransactionItemPayload[];
};

export type CreateDeliveryChallanRequest = {
  userId: number;
  customerName?: string;
  amount?: number;
  stateOfSupply?: string;
  description?: string;
  refPrefix?: string;
  refNo?: string;
  date?: NullableDate;
  dueDate?: NullableDate;
  items?: SaleTransactionItemPayload[];
};

export type CreateSaleInvoiceRequest = {
  userId: number;
  customerName?: string;
  phoneNumber?: string;
  status?: 'CASH' | 'CREDIT';
  paymentType?: string;
  amount?: number;
  receivedAmount?: number;
  balanceDue?: number;
  stateOfSupply?: string;
  description?: string;
  refPrefix?: string;
  refNo?: string;
  date?: NullableDate;
  dueDate?: NullableDate;
  items?: SaleTransactionItemPayload[];
};

export type CreateQuotationRequest = {
  userId: number;
  customerName?: string;
  customerBalance?: number;
  amount?: number;
  stateOfSupply?: string;
  description?: string;
  refPrefix?: string;
  refNo?: string;
  date?: NullableDate;
  items?: SaleTransactionItemPayload[];
};

export const createQuotation = async (payload: CreateQuotationRequest) => {
  const body = {
    ...payload,
    date: toApiDate(payload.date),
  };
  const res = await api.post('/api/v1/quotations', body);
  return res.data;
};

export const createSaleOrder = async (payload: CreateSaleOrderRequest) => {
  const body = {
    ...payload,
    date: toApiDate(payload.date),
    dueDate: toApiDate(payload.dueDate),
  };
  const res = await api.post('/api/v1/sale-orders', body);
  return res.data;
};

export const createDeliveryChallan = async (payload: CreateDeliveryChallanRequest) => {
  const body = {
    ...payload,
    date: toApiDate(payload.date),
    dueDate: toApiDate(payload.dueDate),
  };
  const res = await api.post('/api/v1/delivery-challans', body);
  return res.data;
};

export const createSaleInvoice = async (payload: CreateSaleInvoiceRequest) => {
  const body = {
    ...payload,
    date: toApiDate(payload.date),
    dueDate: toApiDate(payload.dueDate),
  };
  const res = await api.post('/api/v1/sale-invoices', body);
  return res.data;
};

// Conversion functions
export const convertQuotationToSaleOrder = async (quotationId: number, payload?: Partial<CreateSaleOrderRequest>) => {
  const body = payload ? {
    ...payload,
    date: toApiDate(payload.date),
    dueDate: toApiDate(payload.dueDate),
  } : {};
  const res = await api.post(`/api/v1/sale-orders/convert-from-quotation/${quotationId}`, body);
  return res.data;
};

export const convertSaleOrderToDeliveryChallan = async (saleOrderId: number, payload?: Partial<CreateDeliveryChallanRequest>) => {
  const body = payload ? {
    ...payload,
    date: toApiDate(payload.date),
    dueDate: toApiDate(payload.dueDate),
  } : {};
  const res = await api.post(`/api/v1/delivery-challans/convert-from-sale-order/${saleOrderId}`, body);
  return res.data;
};

export const convertDeliveryChallanToSaleInvoice = async (deliveryChallanId: number, payload?: Partial<CreateSaleInvoiceRequest>) => {
  const body = payload ? {
    ...payload,
    date: toApiDate(payload.date),
    dueDate: toApiDate(payload.dueDate),
  } : {};
  const res = await api.post(`/api/v1/sale-invoices/convert-from-delivery-challan/${deliveryChallanId}`, body);
  return res.data;
};

// Fetch functions for conversion
export const getQuotationById = async (id: number, userId: number) => {
  const res = await api.get(`/api/v1/quotations/${id}?userId=${userId}`);
  return res.data;
};

export const getSaleOrderById = async (id: number, userId: number) => {
  const res = await api.get(`/api/v1/sale-orders/${id}?userId=${userId}`);
  return res.data;
};

export const getDeliveryChallanById = async (id: number, userId: number) => {
  const res = await api.get(`/api/v1/delivery-challans/${id}?userId=${userId}`);
  return res.data;
};

// Sale Return types and functions
export type CreateSaleReturnRequest = {
  userId: number;
  saleInvoiceId?: number;
  customerName?: string;
  phoneNumber?: string;
  invoiceDate?: NullableDate;
  invoiceNo?: string;
  amount?: number;
  reason?: string;
  refundStatus?: 'PENDING' | 'REFUNDED' | 'NOT_APPLICABLE';
  refundAmount?: number;
  refPrefix?: string;
  refNo?: string;
  date?: NullableDate;
  items?: SaleTransactionItemPayload[];
};

export const createSaleReturn = async (payload: CreateSaleReturnRequest) => {
  const body = {
    ...payload,
    date: toApiDate(payload.date),
    invoiceDate: toApiDate(payload.invoiceDate),
  };
  const res = await api.post('/api/v1/sale-returns', body);
  return res.data;
};

export const getSaleReturnsByUser = async (userId: number) => {
  const res = await api.get('/api/v1/sale-returns');
  return res.data;
};

export const getSaleReturnById = async (id: number) => {
  const res = await api.get(`/api/v1/sale-returns/${id}`);
  return res.data;
};

export const getSaleReturnsBySaleInvoice = async (saleInvoiceId: number) => {
  const res = await api.get(`/api/v1/sale-returns/sale-invoice/${saleInvoiceId}`);
  return res.data;
};

export const updateSaleReturn = async (id: number, payload: Partial<CreateSaleReturnRequest>) => {
  const body = {
    ...payload,
    date: toApiDate(payload.date),
    invoiceDate: toApiDate(payload.invoiceDate),
  };
  const res = await api.put(`/api/v1/sale-returns/${id}`, body);
  return res.data;
};

export const deleteSaleReturn = async (id: number) => {
  const res = await api.delete(`/api/v1/sale-returns/${id}`);
  return res.data;
};

// Sale Invoice fetch functions
export const getSaleInvoiceById = async (id: number) => {
  const res = await api.get(`/api/v1/sale-invoices/${id}`);
  return res.data;
};

export const getSaleInvoicesByUser = async () => {
  const res = await api.get('/api/v1/sale-invoices');
  return res.data;
};

