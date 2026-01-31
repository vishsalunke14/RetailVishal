package com.example.gstapp.dto.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CustomerWiseSalesReportDTO {
    private Long customerId;
    private String customerName;
    private String phone;
    private String email;
    private Integer transactionCount;
    private BigDecimal totalSales;
    private BigDecimal totalReceived;
    private BigDecimal outstandingBalance;
    private LocalDate firstTransactionDate;
    private LocalDate lastTransactionDate;
    private BigDecimal averageTransactionValue;
}

