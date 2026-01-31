package com.example.wallet_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoanEmiDeductionRequest {
    private Long userId;
    private Long loanId;
    private Integer installmentNumber;
    private BigDecimal emiAmount;
}