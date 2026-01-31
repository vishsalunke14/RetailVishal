package com.example.gstapp.dto.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CashFlowReportDTO {
    private LocalDate date;
    private BigDecimal openingBalance;
    private BigDecimal cashIn; // Sales, Payments received
    private BigDecimal cashOut; // Purchases, Expenses, Payments made
    private BigDecimal closingBalance;
    private String description;
}

