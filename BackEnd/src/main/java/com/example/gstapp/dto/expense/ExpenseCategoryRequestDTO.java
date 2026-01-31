package com.example.gstapp.dto.expense;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExpenseCategoryRequestDTO {

    @NotBlank(message = "Category name is required")
    private String categoryName;

    @NotBlank(message = "Expense type is required")
    private String expenseType; // e.g., "Direct Expense", "Indirect Expense"

}

