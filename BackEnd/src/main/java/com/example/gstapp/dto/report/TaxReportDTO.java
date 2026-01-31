package com.example.gstapp.dto.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TaxReportDTO {
    private String taxType; // CGST, SGST, IGST
    private BigDecimal taxRate;
    private BigDecimal taxableAmount;
    private BigDecimal taxAmount;
    private Integer transactionCount;
    private BigDecimal totalAmount; // taxableAmount + taxAmount
}

