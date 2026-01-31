package com.example.gstapp.dto.wallet;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class BusinessWalletDTO {
    private Long id;
    private Long userId;
    private BigDecimal currentBalance;
    private BigDecimal amount;
    private BigDecimal loanPaidAmount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // Constructors
    public BusinessWalletDTO() {
    }

    public BusinessWalletDTO(Long id, Long userId, BigDecimal currentBalance, BigDecimal amount,
                            BigDecimal loanPaidAmount, LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.id = id;
        this.userId = userId;
        this.currentBalance = currentBalance;
        this.amount = amount;
        this.loanPaidAmount = loanPaidAmount;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

}

