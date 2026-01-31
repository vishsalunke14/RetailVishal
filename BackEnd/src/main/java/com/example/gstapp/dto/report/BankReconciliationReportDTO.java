package com.example.gstapp.dto.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BankReconciliationReportDTO {
    private Long bankId;
    private String bankName;
    private String accountNumber;
    private LocalDate statementDate;
    private BigDecimal bankBalance;
    private BigDecimal bookBalance;
    private BigDecimal difference;
    private BigDecimal depositsInTransit;
    private BigDecimal outstandingCheques;
    private BigDecimal adjustedBalance;
}

