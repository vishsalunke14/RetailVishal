package com.example.gstapp.dto.expense;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExpenseRequestDTO {

    @NotBlank(message = "Expense number is required")
    private String expenseNo;

    @NotNull(message = "Expense item ID is required")
    private Long itemId;

    @NotNull(message = "Expense date is required")
    private LocalDate expenseDate;

    @NotBlank(message = "Category is required")
    private String category;

    private String description;
    private String checkNo;

    @Min(value = 0, message = "Cash amount cannot be negative")
    private BigDecimal cash;

    @Min(value = 0, message = "Cheque amount cannot be negative")
    private BigDecimal cheque;

    @NotNull(message = "Quantity is required")
    @Positive(message = "Quantity must be greater than 0")
    private BigDecimal quantity;

    @NotNull(message = "Rate is required")
    @Positive(message = "Rate must be greater than 0")
    private BigDecimal rate;

    // userId is set automatically by the controller from JWT token, not required in request
    private Long userId;

}

