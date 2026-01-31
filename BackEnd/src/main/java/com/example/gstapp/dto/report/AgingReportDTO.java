package com.example.gstapp.dto.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AgingReportDTO {
    private String partyName;
    private String partyType; // CUSTOMER or SUPPLIER
    private BigDecimal totalOutstanding;
    private BigDecimal notDue; // 0-30 days
    private BigDecimal days31to60;
    private BigDecimal days61to90;
    private BigDecimal days91to120;
    private BigDecimal over120Days;
    private LocalDate lastTransactionDate;
    private Long invoiceCount;
}

