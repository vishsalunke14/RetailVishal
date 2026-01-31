import api from './api';
import { PurchaseDTO, PurchaseResponseDTO } from './purchaseService';

export interface PurchaseReturnItemDTO {
    id?: number;
    itemName: string;
    quantity: number;
    unit?: string;
    rate: number;
    taxIncluded?: boolean;
    amount: number;
    description?: string;
    image?: any; // Assuming byte array or base64 string
    document?: any;
}

export interface PurchaseReturnRequestDTO {
    refNo?: string;
    refPrefix?: string;
    purchaseInvoiceId?: number;
    customerName: string; // Supplier Name
    phoneNumber?: string;
    invoiceDate?: string;
    invoiceNo?: string;
    amount: number;
    reason?: string;
    refundStatus?: string;
    refundAmount?: number;
    date: string; // YYYY-MM-DD
    userId: number;
    items: PurchaseReturnItemDTO[];
}

export interface PurchaseReturnResponseDTO {
    id: number;
    refNo: string;
    refPrefix: string;
    purchaseInvoiceId: number;
    customerName: string;
    phoneNumber: string;
    invoiceDate: string;
    invoiceNo: string;
    amount: number;
    reason: string;
    refundStatus: string;
    refundAmount: number;
    date: string;
    userId: number;
    items: PurchaseReturnItemDTO[];
}

// POST /api/v1/purchase-returns
export async function createPurchaseReturn(data: PurchaseReturnRequestDTO): Promise<PurchaseReturnResponseDTO> {
    const res = await api.post<PurchaseReturnResponseDTO>('/api/v1/purchase-returns', data);
    return res.data;
}

// GET /api/v1/purchase-returns/purchase-invoice/{id}
export async function getPurchaseReturnsByPurchaseInvoice(purchaseInvoiceId: number): Promise<PurchaseReturnResponseDTO[]> {
    const res = await api.get<PurchaseReturnResponseDTO[]>(`/api/v1/purchase-returns/purchase-invoice/${purchaseInvoiceId}`);
    return res.data || [];
}

// GET /api/v1/purchase-returns
export async function getPurchaseReturns(): Promise<PurchaseReturnResponseDTO[]> {
    const res = await api.get<PurchaseReturnResponseDTO[]>('/api/v1/purchase-returns');
    return res.data || [];
}
