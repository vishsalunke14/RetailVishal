package com.example.gstapp.dto.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreditPeriodAnalysisDTO {
    private String partyName;
    private String partyType; // CUSTOMER or SUPPLIER
    private LocalDate invoiceDate;
    private LocalDate dueDate;
    private Long daysOverdue;
    private BigDecimal invoiceAmount;
    private BigDecimal outstandingAmount;
    private String status; // CURRENT, OVERDUE, CRITICAL
}

