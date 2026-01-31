package com.example.gstapp.dto.expense;

import lombok.Data;

@Data
public class ExpenseCategoryDTO {

    private Long id;
    private String categoryName;
    private String expenseType;

    // --- Constructors ---
    public ExpenseCategoryDTO() {}

    public ExpenseCategoryDTO(Long id, String categoryName, String expenseType) {
        this.id = id;
        this.categoryName = categoryName;
        this.expenseType = expenseType;
    }


}

