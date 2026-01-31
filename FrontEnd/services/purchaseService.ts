import api from './api';
import { getUserData } from '@/utils/auth';

export interface SupplierInfoDTO {
    id?: number;
    name: string;
    phone: string;
    address?: string;
    email?: string;
    gstin?: string;
}

export interface CustomerInfoDTO {
    id?: number;
    name: string;
    phone: string;
    address?: string;
    email?: string;
    gstin?: string;
}

export interface ItemInfoDTO {
    id?: number;
    name: string;
    code?: string;
    quantity: number;
    primaryUnit?: string;
    purchasePrice: number;
    salePrice?: number;
    salePriceMode?: string;
    taxRate?: number;
    taxType?: string;
    hsnSacCode?: string;
    categoryId?: number;
}

export interface PurchaseDTO {
    id?: number;
    billNo?: string;
    purchaseDate?: string; // ISO date string YYYY-MM-DD
    supplier: SupplierInfoDTO;
    items: ItemInfoDTO[];
}

export interface PurchaseResponseDTO {
    id: number;
    billNo: string;
    purchaseDate: string;
    supplier: SupplierInfoDTO;
    items: ItemInfoDTO[];
    totalAmount: number;
}

// POST /api/v1/purchases
export async function createPurchase(purchase: PurchaseDTO): Promise<PurchaseResponseDTO> {
    const userData = await getUserData();
    // We might want to attach userId if the backend supports it in the DTO,
    // but looking at the backend code, it doesn't seem to explicitly Require userId in the PurchaseDTO payload,
    // as it is likely using the authenticated user context or just simple recording.
    // However, PurchaseDTO on backend does not have userId.

    const res = await api.post<PurchaseResponseDTO>('/api/v1/purchases', purchase);
    return res.data;
}

// GET /api/v1/purchases
export async function getPurchases(): Promise<PurchaseResponseDTO[]> {
    const res = await api.get<PurchaseResponseDTO[]>('/api/v1/purchases');
    return res.data || [];
}
