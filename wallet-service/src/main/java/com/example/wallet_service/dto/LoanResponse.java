package com.example.wallet_service.dto;

import com.example.wallet_service.enums.LoanStatus;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class LoanResponse {
    private Long loanId;
    private Long userId;
    private BigDecimal amount;
    private BigDecimal approvedAmount;
    private Integer tenureMonths;
    private LoanStatus status;
    private String rejectionReason;
    private String adminMessage;
    private String userMessage;
    private LocalDateTime createdAt;
    private LocalDateTime approvedAt;
    private String transactionId;
    private List<InstallmentDTO> installments;
}
