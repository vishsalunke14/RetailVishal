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
public class BusinessWalletResponseDTO {

    private Long id;
    private Long userId;
    private String username;
    private BigDecimal currentBalance;
    private BigDecimal amount;
    private BigDecimal loanPaidAmount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

}

