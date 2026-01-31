import api from "@/services/api";

export interface PaymentDTO {
    receiptNo: string;
    paymentDate: string;
    partyName: string;
    partyPhoneNumber: string;
    partyEmail: string;
    amount: number; // Assuming BigDecimal maps to number in TypeScript
    totalAmount: number;
    partyType: string; // 'customer' | 'supplier'
}

function toLocalDateString(d: Date | string): string {
    if (typeof d === 'string') return d;
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;
}

export async function createPayment(payload: PaymentDTO, type: string) {
    const body: any = {...payload, paymentDate: toLocalDateString(payload.paymentDate)};
    try {
        console.log("[createPayment] Request payload:", body);
        const res = await api.post<PaymentDTO>(`/api/v1/payments/${type}`, body);
        console.log("[createPayment] Success:", res.status);
        return res.status;
    } catch (err: any) {
        const status = err?.response?.status;
        const data = err?.response?.data;
        const url = err?.config?.url;
        console.error('[createPayment] POST failed', {url, status, data});
        throw err;
    }
}