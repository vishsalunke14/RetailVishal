package com.example.gstapp.dto.wallet;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BusinessWalletRequestDTO {

    @NotNull(message = "User ID is required")
    private Long userId;

    private BigDecimal currentBalance;
    private BigDecimal amount;
    private BigDecimal loanPaidAmount;

}

