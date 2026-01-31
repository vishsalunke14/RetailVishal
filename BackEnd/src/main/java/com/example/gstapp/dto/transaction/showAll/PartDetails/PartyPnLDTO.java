package com.example.gstapp.dto.transaction.showAll.PartDetails;

import lombok.*;
import java.math.BigDecimal;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PartyPnLDTO {

    private Long supplierId;
    private String supplierName;
    private String email;
    private String phone;
    private String gstin;

    // Financial Summary
    private BigDecimal openingBalance;
    private BigDecimal totalPurchases;      // Money you owe (payable)
    private BigDecimal totalSales;          // Money they owe you (receivable)
    private BigDecimal totalPayments;       // Payments made to supplier
    private BigDecimal totalReceipts;       // Receipts from supplier
    private BigDecimal closingBalance;      // Net balance

    // NEW FIELDS for P&L calculation
    private Integer totalTransactions;      // Total count of transactions
    private BigDecimal profitLoss;          // Profit or Loss (Sales - Purchases)

    // Transaction counts
    private Integer purchaseCount;
    private Integer saleCount;
    private Integer paymentCount;
    private Integer receiptCount;

    // Detailed transactions (optional)
    private List<TransactionDetail> transactions;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class TransactionDetail {
        private String transactionType;  // PURCHASE, SALE, PAYMENT, RECEIPT
        private String invoiceNumber;
        private String date;
        private BigDecimal debit;
        private BigDecimal credit;
        private BigDecimal balance;
        private String description;
    }

    /**
     * Calculate closing balance based on opening balance and transactions
     * Closing = Opening + (Purchases - Payments) - (Sales - Receipts)
     */
    public void calculateClosingBalance() {
        BigDecimal opening = openingBalance != null ? openingBalance : BigDecimal.ZERO;
        BigDecimal purchases = totalPurchases != null ? totalPurchases : BigDecimal.ZERO;
        BigDecimal sales = totalSales != null ? totalSales : BigDecimal.ZERO;
        BigDecimal payments = totalPayments != null ? totalPayments : BigDecimal.ZERO;
        BigDecimal receipts = totalReceipts != null ? totalReceipts : BigDecimal.ZERO;

        this.closingBalance = opening
                .add(purchases)
                .subtract(payments)
                .subtract(sales)
                .add(receipts);
    }

    /**
     * Calculate Profit & Loss
     * P&L = Total Sales - Total Purchases
     * Positive = Profit, Negative = Loss
     */
    public void calculateProfitLoss() {
        BigDecimal sales = totalSales != null ? totalSales : BigDecimal.ZERO;
        BigDecimal purchases = totalPurchases != null ? totalPurchases : BigDecimal.ZERO;

        this.profitLoss = sales.subtract(purchases);
    }

    /**
     * Calculate total transaction count
     */
    public void calculateTotalTransactions() {
        int purchase = purchaseCount != null ? purchaseCount : 0;
        int sale = saleCount != null ? saleCount : 0;
        int payment = paymentCount != null ? paymentCount : 0;
        int receipt = receiptCount != null ? receiptCount : 0;

        this.totalTransactions = purchase + sale + payment + receipt;
    }

    /**
     * Calculate all derived fields
     */
    public void calculateAll() {
        calculateClosingBalance();
        calculateProfitLoss();
        calculateTotalTransactions();
    }
}