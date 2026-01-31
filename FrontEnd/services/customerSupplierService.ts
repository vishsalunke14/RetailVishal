import api from './api';

// Types for Spring controller usage
export interface CreateCustomerParams {
  name: string;
  phone: string;
  email?: string;
}

export interface SupplierPayload {
  user: { id: number }; // nested user object
  name: string;
  phone: string;
  email?: string;
  address?: string;
  gstin?: string;
  state?: string; // if you added state column
  paymentStatus?: string; // 'pay' | 'receive'
  openingBalance?: number; // sent as number for BigDecimal
  gstType?: string;
}

// Create Customer using @RequestParam as in your controller
// POST /api/v1/customers?name=...&phone=...&email=...
export async function createCustomer(params: CreateCustomerParams) {
  const { name, phone, email } = params;
  const res = await api.post('/api/v1/customers', null, {
    params: { name, phone, email },
  });
  return res.data;
}

// GET /api/v1/customers
export async function getCustomers() {
  const res = await api.get('/api/v1/customers');
  return res.data;
}

// Create Supplier using @RequestBody as in your controller
// POST /api/v1/suppliers
export async function createSupplier(payload: SupplierPayload) {
  const res = await api.post('/api/v1/suppliers', payload);
  return res.data;
}


// GET /api/v1/suppliers
export async function getSuppliers() {
  const res = await api.get('/api/v1/suppliers');
  return res.data;
}

// GET /api/v1/suppliers/{id}
export async function getSupplierById(id: number | string) {
  const res = await api.get(`/api/v1/suppliers/${id}`);
  return res.data;
}

// PUT /api/v1/suppliers/{id}
export async function updateSupplier(id: number | string, payload: Partial<SupplierPayload>) {
  const res = await api.put(`/api/v1/suppliers/${id}`, payload);
  return res.data;
}
