package com.example.gstapp.dto.wallet;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreditRequestRequestDTO {

    private String requestNumber;

    @NotNull(message = "User ID is required")
    private Long userId;

    @NotNull(message = "Requested amount is required")
    @Positive(message = "Requested amount must be greater than 0")
    private BigDecimal requestedAmount;

    private BigDecimal currentLoanAmount;

    private String status; // PENDING, APPROVED, REJECTED, ACCEPTED

    private Boolean isAccepted;

    private String remarks;

}

