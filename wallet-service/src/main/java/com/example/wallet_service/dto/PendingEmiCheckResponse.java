package com.example.wallet_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PendingEmiCheckResponse {
    private boolean hasPendingEmi;
    private boolean canProceed;
    private boolean emiDeducted;

    private BigDecimal emiAmount;
    private BigDecimal currentBalance;
    private BigDecimal newBalance;
    private BigDecimal shortfall;

    private Long loanId;
    private Integer installmentNumber;
    private LocalDate dueDate;

    private String message;
}