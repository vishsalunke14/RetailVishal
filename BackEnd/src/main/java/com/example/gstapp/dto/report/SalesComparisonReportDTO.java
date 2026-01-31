package com.example.gstapp.dto.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SalesComparisonReportDTO {
    private String period; // e.g., "January 2025", "Q1 2025"
    private Integer transactionCount;
    private BigDecimal totalSales;
    private BigDecimal totalReceived;
    private BigDecimal outstanding;
    private BigDecimal growthPercentage; // compared to previous period
    private BigDecimal averageTransactionValue;
}

