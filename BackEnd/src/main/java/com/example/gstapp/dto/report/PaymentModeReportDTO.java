package com.example.gstapp.dto.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PaymentModeReportDTO {
    private String paymentMode; // CASH, CHEQUE, BANK_TRANSFER, WALLET, UPI
    private Integer transactionCount;
    private BigDecimal totalAmount;
    private BigDecimal percentageOfTotal;
}

