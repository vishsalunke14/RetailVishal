import api from './api';

// DTOs matching backend Java classes
export interface QuotationItemRequestDTO {
  itemName: string;
  quantity: number; // BigDecimal on backend; send number
  unit?: string; // optional
  rate: number; // BigDecimal
  taxIncluded?: boolean; // defaults to false if not provided
}

export interface QuotationRequestDTO {
  userId: number | string;
  customerName: string;
  amount?: number; // BigDecimal, optional (can be calculated from items)
  stateOfSupply?: string;
  description?: string;
  image?: string | null; // Base64 string or null
  date: string; // yyyy-MM-dd (LocalDate)
  refPrefix?: string; // optional, defaults to "QUO"
  items?: QuotationItemRequestDTO[]; // optional, can be empty array
}

export interface QuotationItemResponseDTO {
  id: number;
  itemName: string;
  quantity: number;
  unit?: string;
  rate: number;
  taxIncluded: boolean;
  amount: number; // calculated as rate × quantity
}

export interface QuotationResponseDTO {
  id: number;
  refNo: string; // auto-generated as {PREFIX}-{NUMBER}
  refPrefix: string; // auto-generated as "QUO" if not provided
  customerName: string;
  customerBalance: number; // auto-fetched from customer table
  amount: number;
  stateOfSupply?: string;
  description?: string;
  image?: string | null;
  date: string; // LocalDate
  userId: number;
  items: QuotationItemResponseDTO[];
}

// Helpers
function toLocalDateString(d: Date | string): string {
  if (typeof d === 'string') return d;
  return d.toISOString().slice(0, 10);
}

// ✅ Create Quotation
export async function createQuotation(payload: QuotationRequestDTO) {
  const body: any = { ...payload, date: toLocalDateString(payload.date) };
  try {
    console.log("📋 [createQuotation] Request payload:", body);
    const res = await api.post<QuotationResponseDTO>('/api/v1/quotations', body);
    console.log("✅ [createQuotation] Success:", res.status);
    return res.data;
  } catch (err: any) {
    const status = err?.response?.status;
    const data = err?.response?.data;
    const url = err?.config?.url;
    console.error('[createQuotation] POST failed', { url, status, data });
    throw err;
  }
}

// ✅ Get Quotation by ID
export async function getQuotation(userId: number | string, id: number | string) {
  try {
    console.log("📄 [getQuotation] Fetching quotation:", { userId, id });
    const res = await api.get<QuotationResponseDTO>(`/api/v1/quotations/${id}`, { params: { userId } });
    console.log("✅ [getQuotation] Success:", res.status);
    return res.data;
  } catch (err: any) {
    const status = err?.response?.status;
    const data = err?.response?.data;
    console.error('[getQuotation] GET failed', { status, data });
    throw err;
  }
}

// ✅ List Quotations by User ID
export async function listQuotations(userId: number | string) {
  console.log("📡 [listQuotations] called with:", { userId });

  try {
    const res = await api.get<QuotationResponseDTO[]>(`/api/v1/quotations/user/${userId}`);

    console.log("✅ [listQuotations] success:", {
      status: res.status,
      total: Array.isArray(res.data) ? res.data.length : 0,
    });

    return res.data;
  } catch (err: any) {
    const status = err?.response?.status;
    const data = err?.response?.data;
    const headers = err?.config?.headers;
    const url = err?.config?.url;

    console.error("❌ [listQuotations] GET /api/v1/quotations/user/{userId} failed", {
      url,
      status,
      data,
      headers,
    });

    throw err;
  }
}

// ✅ Update Quotation
export async function updateQuotation(userId: number | string, id: number | string, payload: QuotationRequestDTO) {
  const body = { ...payload, date: toLocalDateString(payload.date) };
  try {
    console.log("✏️ [updateQuotation] Updating quotation:", { userId, id, body });
    const res = await api.put<QuotationResponseDTO>(`/api/v1/quotations/${id}`, body);
    console.log("✅ [updateQuotation] Success:", res.status);
    return res.data;
  } catch (err: any) {
    const status = err?.response?.status;
    const data = err?.response?.data;
    console.error('[updateQuotation] PUT failed', { status, data });
    throw err;
  }
}

// ✅ Delete Quotation
export async function deleteQuotation(userId: number | string, id: number | string) {
  try {
    console.log("🗑️ [deleteQuotation] Deleting quotation:", { userId, id });
    await api.delete(`/api/v1/quotations/${id}`, { params: { userId } });
    console.log("✅ [deleteQuotation] Success");
  } catch (err: any) {
    const status = err?.response?.status;
    const data = err?.response?.data;
    console.error('[deleteQuotation] DELETE failed', { status, data });
    throw err;
  }
}

