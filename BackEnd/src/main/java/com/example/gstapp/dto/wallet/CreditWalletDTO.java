package com.example.gstapp.dto.wallet;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class CreditWalletDTO {
    private Long id;
    private Long userId;
    private BigDecimal currentBalance;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // Constructors
    public CreditWalletDTO() {
    }

    public CreditWalletDTO(Long id, Long userId, BigDecimal currentBalance,
                          LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.id = id;
        this.userId = userId;
        this.currentBalance = currentBalance;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

}

