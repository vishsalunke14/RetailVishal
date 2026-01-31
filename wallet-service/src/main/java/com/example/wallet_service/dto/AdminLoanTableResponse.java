package com.example.wallet_service.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class AdminLoanTableResponse {
    private String username; // Replaces transactionId
    private Long userId;
    private BigDecimal requestedAmount;
    private Integer tenureMonths;
    private BigDecimal emiAmount;
}
