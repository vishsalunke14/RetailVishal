package com.example.gstapp.dto.expense;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExpenseResponseDTO {

    private Long id;
    private String expenseNo;
    private Long itemId;
    private String itemName;
    private LocalDate expenseDate;
    private String category;
    private String description;
    private String checkNo;
    private BigDecimal cash;
    private BigDecimal cheque;
    private BigDecimal quantity;
    private BigDecimal rate;
    private BigDecimal amount;
    private Long userId;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

}

