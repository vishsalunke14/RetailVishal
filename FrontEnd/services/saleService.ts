// src/services/saleService.ts
import api from "./api";

// Types to match your backend DTOs
export type SaleTransactionDTO = {
    id: number;
    customerName?: string;
    refNo?: string;
    date?: string; // ISO date string
    amount?: number;
    balance?: number;
    status?: string;
};

export type SalesReportResponseDTO = {
    noOfTransaction: number;
    totalSale: string | number; // BigDecimal from backend - may come as string
    balanceDue: string | number;
    transactions: SaleTransactionDTO[];
};

export type SalesReportRequestDTO = {
    startDate: string; // YYYY-MM-DD
    endDate: string; // YYYY-MM-DD
    transactionType?: string;
    partyFilter?: string;
};

// POST /api/v1/sale-report/get-report
export async function getSaleReport(request: SalesReportRequestDTO): Promise<SalesReportResponseDTO> {
    const resp = await api.post<SalesReportResponseDTO>("/api/v1/sale-report/get-report", request);
    return resp.data;
}

// GET /api/v1/sale-report/report (query params)
export async function getSaleReportByParams(
    startDate: string,
    endDate: string,
    transactionType = "ALL",
    partyFilter = "ALL_PARTY"
): Promise<SalesReportResponseDTO> {
    const resp = await api.get<SalesReportResponseDTO>("/api/v1/sale-report/report", {
        params: {
            startDate,
            endDate,
            transactionType,
            partyFilter,
        },
    });
    return resp.data;
}

// GET /api/v1/sale-report/report/current-month
export async function getCurrentMonthReport(): Promise<SalesReportResponseDTO> {
    const resp = await api.get<SalesReportResponseDTO>("/api/v1/sale-report/report/current-month");
    return resp.data;
}
