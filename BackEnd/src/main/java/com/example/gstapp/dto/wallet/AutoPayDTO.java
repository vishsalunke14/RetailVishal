package com.example.gstapp.dto.wallet;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class AutoPayDTO {
    private Long id;
    private Long userId;
    private BigDecimal topUpAmount;
    private BigDecimal triggerAmount;
    private Boolean isActive;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // Constructors
    public AutoPayDTO() {
    }

    public AutoPayDTO(Long id, Long userId, BigDecimal topUpAmount, BigDecimal triggerAmount,
                     Boolean isActive, LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.id = id;
        this.userId = userId;
        this.topUpAmount = topUpAmount;
        this.triggerAmount = triggerAmount;
        this.isActive = isActive;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

}

