package com.example.wallet_service.dto;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class LoanApprovalRequest {
    private BigDecimal approvedAmount;
    private String message;
    private Long userId; // Optional, for approval by userId if needed
}
