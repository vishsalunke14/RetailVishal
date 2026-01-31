import api from './api';

// DTOs matching backend Java classes
export interface InvoiceItemRequestDTO {
  itemId?: number;
  itemName: string;
  description?: string | null;
  quantity: number; // BigDecimal on backend; send number
  unitPrice: number; // BigDecimal
  // Snapshot GST meta for the line. Backend will still recompute using item + HSN.
  hsnCode?: string | null;
  gstRate?: number | null;
  taxType?: 'WITHOUT_TAX' | 'TAX_EXCLUSIVE' | 'TAX_INCLUSIVE';
}

export interface InvoiceRequestDTO {
  invoiceNumber?: string; // optional; backend auto-generates if missing or duplicate
  date: string; // yyyy-MM-dd (LocalDate)
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  status?: 'CREDIT' | 'CASH';
  paidAmount?: number; // BigDecimal, only for CREDIT
  totalAmount?: number; // BigDecimal
  taxAmount?: number; // BigDecimal
  grandTotal?: number; // BigDecimal
  items: InvoiceItemRequestDTO[];
}

export interface InvoiceItemResponseDTO {
  itemName: string;
  quantity: number;
  price: number;
  tax: number;
  gstRate?: number;
}

export interface InvoiceResponseDTO {
  id: number;
  invoiceNumber: string;
  invoiceDate: string; // LocalDate
  status: string;
  totalAmount: number;
  taxAmount: number;
  grandTotal: number;
  paidAmount: number;
  remainingAmount: number;
  customerId?: number | null;
  customerName?: string | null;
  customerPhone?: string | null;
  items: InvoiceItemResponseDTO[];
  zeroStockItems?: string[];
}

// Helpers
function toLocalDateString(d: Date | string): string {
  if (typeof d === 'string') return d;
  return d.toISOString().slice(0, 10);
}

// ✅ Create Invoice
export async function createInvoice(payload: InvoiceRequestDTO) {
  const body: any = { ...payload, date: toLocalDateString(payload.date) };
  if (!body.invoiceNumber) {
    delete body.invoiceNumber; // let backend generate unique number
  }
  try {
    console.log("🧾 [createInvoice] Request payload:", body);
    const res = await api.post<InvoiceResponseDTO>('/api/v1/invoices', body);
    console.log("✅ [createInvoice] Success:", res.status);
    return res.data;
  } catch (err: any) {
    const status = err?.response?.status;
    const data = err?.response?.data;
    const url = err?.config?.url;
    console.error('[createInvoice] POST failed', { url, status, data });
    throw err;
  }
}

// ✅ Get Invoice by ID
export async function getInvoice(id: number | string) {
  try {
    console.log("📄 [getInvoice] Fetching invoice:", { id });
    const res = await api.get<InvoiceResponseDTO>(`/api/v1/invoices/${id}`);
    console.log("✅ [getInvoice] Success:", res.status);
    return res.data;
  } catch (err: any) {
    const status = err?.response?.status;
    const data = err?.response?.data;
    console.error('[getInvoice] GET failed', { status, data });
    throw err;
  }
}


export async function listInvoices(params?: Record<string, any>) {
  console.log("📡 [listInvoices] called with:", { params });

  try {
    const res = await api.get(`/api/v1/invoices`, { params });

    console.log(" [listInvoices] success:", {
      status: res.status,
      total: Array.isArray(res.data?.content)
        ? res.data.content.length
        : Array.isArray(res.data)
          ? res.data.length
          : 0,
    });

    return res.data;
  } catch (err: any) {
    const status = err?.response?.status;
    const data = err?.response?.data;
    const headers = err?.config?.headers;
    const url = err?.config?.url;

    console.error("❌ [listInvoices] GET /api/v1/invoices failed", {
      url,
      status,
      data,
      headers,
    });

    throw err;
  }
}

// ✅ Update Invoice
export async function updateInvoice(id: number | string, payload: InvoiceRequestDTO) {
  const body = { ...payload, date: toLocalDateString(payload.date) };
  try {
    console.log("✏️ [updateInvoice] Updating invoice:", { id, body });
    const res = await api.put<InvoiceResponseDTO>(`/api/v1/invoices/${id}`, body);
    console.log("✅ [updateInvoice] Success:", res.status);
    return res.data;
  } catch (err: any) {
    const status = err?.response?.status;
    const data = err?.response?.data;
    console.error('[updateInvoice] PUT failed', { status, data });
    throw err;
  }
}

// ✅ Delete Invoice
export async function deleteInvoice(id: number | string) {
  try {
    console.log("🗑️ [deleteInvoice] Deleting invoice:", { id });
    await api.delete(`/api/v1/invoices/${id}`);
    console.log("✅ [deleteInvoice] Success");
  } catch (err: any) {
    const status = err?.response?.status;
    const data = err?.response?.data;
    console.error('[deleteInvoice] DELETE failed', { status, data });
    throw err;
  }
}
