import api from './api';
import type {
  ApiResponse,
  Party,
  CreatePartyRequest,
  UpdatePartyRequest,
  PaginatedResponse,
  PaginationParams,
  PartyStatement,
} from '../types/api';

export async function createParty(payload: CreatePartyRequest) {
  const { data } = await api.post<ApiResponse<Party>>('/parties', payload);
  return data.data;
}

export async function getParties(params?: PaginationParams) {
  const { data } = await api.get<ApiResponse<PaginatedResponse<Party>>>('/parties', { params });
  return data.data;
}

export async function getPartyById(id: string) {
  const { data } = await api.get<ApiResponse<Party>>(`/parties/${id}`);
  return data.data;
}

export async function updateParty(payload: UpdatePartyRequest) {
  const { id, ...rest } = payload;
  const { data } = await api.put<ApiResponse<Party>>(`/parties/${id}`, rest);
  return data.data;
}

export async function deleteParty(id: string) {
  const { data } = await api.delete<ApiResponse<{ id: string }>>(`/parties/${id}`);
  return data.data;
}

export async function getPartyStatement(
  id: string,
  startDate?: string,
  endDate?: string
) {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  const { data } = await api.get<ApiResponse<PartyStatement>>(`/api/v1/parties/${id}/statement`, { params });
  return data.data;
}
