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
public class CommissionDeductionResponse {
    private boolean success;
    private String message;
    private BigDecimal commissionAmount;
    private BigDecimal previousBalance;
    private BigDecimal newBalance;
    private Long transactionId;
}