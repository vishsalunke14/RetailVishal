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
public class AutoPayRequestDTO {

    @NotNull(message = "User ID is required")
    private Long userId;

    @NotNull(message = "Top-up amount is required")
    @Positive(message = "Top-up amount must be greater than 0")
    private BigDecimal topUpAmount;

    @NotNull(message = "Trigger amount is required")
    @Positive(message = "Trigger amount must be greater than 0")
    private BigDecimal triggerAmount;

    private Boolean isActive;

}

