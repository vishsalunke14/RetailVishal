package com.example.wallet_service.dto;

import lombok.Data;
import jakarta.validation.constraints.NotNull;

@Data
public class LoanRejectionRequest {
    @NotNull(message = "userId is required")
    private Long userId;

    @NotNull(message = "Reason is required")
    private String reason;
}
