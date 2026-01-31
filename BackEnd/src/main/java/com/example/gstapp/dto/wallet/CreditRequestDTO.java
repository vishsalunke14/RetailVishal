package com.example.gstapp.dto.wallet;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class CreditRequestDTO {
    private Long id;
    private String requestNumber;
    private Long userId;
    private BigDecimal requestedAmount;
    private BigDecimal currentLoanAmount;
    private String status;
    private Boolean isAccepted;
    private String remarks;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // Constructors
    public CreditRequestDTO() {
    }

    public CreditRequestDTO(Long id, String requestNumber, Long userId, BigDecimal requestedAmount,
                           BigDecimal currentLoanAmount, String status, Boolean isAccepted,
                           String remarks, LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.id = id;
        this.requestNumber = requestNumber;
        this.userId = userId;
        this.requestedAmount = requestedAmount;
        this.currentLoanAmount = currentLoanAmount;
        this.status = status;
        this.isAccepted = isAccepted;
        this.remarks = remarks;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

}

