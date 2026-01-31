// src/services/partyPnLService.ts
import api from "./api";

// Types to match your backend DTOs
export type PartyPnLDTO = {
    supplierId: number;
    supplierName: string;
    email?: string;
    phone?: string;
    gstin?: string;
    openingBalance: string | number;
    totalPurchases: string | number;
    totalSales: string | number;
    totalPayments: string | number;
    totalReceipts: string | number;
    closingBalance: string | number;

    // NEW FIELDS for P&L calculation
    totalTransactions?: number;      // Total count of transactions
    profitLoss?: string | number;    // Profit or Loss (Sales - Purchases)

    // Transaction counts
    purchaseCount?: number;
    saleCount?: number;
    paymentCount?: number;
    receiptCount?: number;
};

export type PartyPnLRequestDTO = {
    startDate: string; // LocalDateTime format: YYYY-MM-DDTHH:mm:ss
    endDate: string; // LocalDateTime format: YYYY-MM-DDTHH:mm:ss
};

// Utility function to convert date to LocalDateTime format
const formatToLocalDateTime = (dateString: string, isEndOfDay: boolean = false): string => {
    // If already in LocalDateTime format, return as is
    if (dateString.includes('T')) {
        return dateString;
    }

    // Convert YYYY-MM-DD to YYYY-MM-DDTHH:mm:ss
    const time = isEndOfDay ? 'T23:59:59' : 'T00:00:00';
    return `${dateString}${time}`;
};

// GET /api/reports/party-pnl - Get all parties P&L with custom date range
export async function getPartyPnL(request: PartyPnLRequestDTO): Promise<PartyPnLDTO[]> {
    const resp = await api.get<PartyPnLDTO[]>("/api/reports/party-pnl", {
        params: {
            startDate: formatToLocalDateTime(request.startDate, false),
            endDate: formatToLocalDateTime(request.endDate, true),
        },
    });
    return resp.data;
}

// GET /api/reports/party-pnl/current-year - Get current year P&L
export async function getCurrentYearPartyPnL(): Promise<PartyPnLDTO[]> {
    const resp = await api.get<PartyPnLDTO[]>("/api/reports/party-pnl/current-year");
    return resp.data;
}

// GET /api/reports/party-pnl/{supplierId} - Get specific party P&L
export async function getPartyPnLById(
    supplierId: number,
    startDate?: string,
    endDate?: string
): Promise<PartyPnLDTO> {
    const params: any = {};

    if (startDate) {
        params.startDate = formatToLocalDateTime(startDate, false);
    }
    if (endDate) {
        params.endDate = formatToLocalDateTime(endDate, true);
    }

    const resp = await api.get<PartyPnLDTO>(`/api/reports/party-pnl/${supplierId}`, {
        params: Object.keys(params).length > 0 ? params : undefined,
    });
    return resp.data;
}