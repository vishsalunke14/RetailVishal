package com.example.wallet_service.dto;

import com.example.wallet_service.enums.InstallmentStatus;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
public class InstallmentDTO {
    private Long installmentId;
    private Integer installmentNumber;
    private BigDecimal emiAmount;
    private LocalDate dueDate;
    private LocalDate paidDate;
    private InstallmentStatus status;
}
