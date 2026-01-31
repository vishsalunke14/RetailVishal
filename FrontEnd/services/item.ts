import api from './api';
import Constants from 'expo-constants';

export type ItemDTO = {
  id: number;
  name: string;
  unitPrice?: number;
  salePrice?: number;
  finalPrice?: number;
  // Extra fields coming from backend ItemResponseDTO
  hsnSacCode?: string;
  taxRate?: number;
};

// GET /api/v1/items or /api/v1/items?q=...
export async function getItems(query?: string): Promise<ItemDTO[]> {
  const params: Record<string, string | number> = {};
  if (query && query.trim()) params.q = query.trim();
  const userId = (Constants.expoConfig?.extra as any)?.userId ?? 1;
  if (userId != null) params.userId = Number(userId);
  const resp = await api.get<ItemDTO[]>('/api/v1/items', { params });
  return resp.data || [];
}

