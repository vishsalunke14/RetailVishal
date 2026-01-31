package com.example.gstapp.dto.wallet;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreditRequestResponseDTO {

    private Long id;
    private String requestNumber;
    private Long userId;
    private String username;
    private BigDecimal requestedAmount;
    private BigDecimal currentLoanAmount;
    private String status;
    private Boolean isAccepted;
    private String remarks;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

}

