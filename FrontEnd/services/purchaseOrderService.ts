import api from './api';
import { getUserData } from '@/utils/auth';

export interface PurchaseOrderItemDTO {
  id?: number;
  itemId: number;
  quantity: number;
  unit: string;
  rate: number;
  taxIncluded: boolean;
  amount: number;
}

export interface PurchaseOrderDTO {
  id?: number;
  supplierId: number;
  partyName?: string;
  dueDate: string; // ISO date string
  totalAmount: number;
  advanceAmount?: number;
  balanceDue?: number;
  paymentType?: string; // CASH, CHEQUE, BANK
  refNo?: string;
  description?: string;
  stateOfSupply?: string;
  userId?: number;
  items: PurchaseOrderItemDTO[];
}

// POST /api/v1/purchase-orders
export async function createPurchaseOrder(order: PurchaseOrderDTO): Promise<PurchaseOrderDTO> {
  const userData = await getUserData();
  if (!userData?.id) {
    throw new Error('User not authenticated');
  }

  const payload: PurchaseOrderDTO = {
    ...order,
    userId: Number(userData.id),
  };

  const res = await api.post<PurchaseOrderDTO>('/api/v1/purchase-orders', payload);
  return res.data;
}

// GET /api/v1/purchase-orders
export async function getPurchaseOrders(): Promise<PurchaseOrderDTO[]> {
  const res = await api.get<PurchaseOrderDTO[]>('/api/v1/purchase-orders');
  return res.data || [];
}

// GET /api/v1/purchase-orders/{id}
export async function getPurchaseOrderById(id: number): Promise<PurchaseOrderDTO> {
  const res = await api.get<PurchaseOrderDTO>(`/api/v1/purchase-orders/${id}`);
  return res.data;
}

