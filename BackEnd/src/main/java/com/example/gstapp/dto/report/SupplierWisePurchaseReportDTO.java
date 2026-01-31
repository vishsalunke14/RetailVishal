package com.example.gstapp.dto.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SupplierWisePurchaseReportDTO {
    private Long supplierId;
    private String supplierName;
    private String phone;
    private String email;
    private Integer transactionCount;
    private BigDecimal totalPurchases;
    private BigDecimal totalPaid;
    private BigDecimal outstandingBalance;
    private LocalDate firstTransactionDate;
    private LocalDate lastTransactionDate;
    private BigDecimal averageTransactionValue;
}

