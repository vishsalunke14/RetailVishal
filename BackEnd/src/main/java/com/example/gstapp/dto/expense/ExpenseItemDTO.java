package com.example.gstapp.dto.expense;

import lombok.Data;

@Data
public class ExpenseItemDTO {

    private Long id;
    private String itemName;

    // --- Constructors ---
    public ExpenseItemDTO() {}

    public ExpenseItemDTO(Long id, String itemName) {
        this.id = id;
        this.itemName = itemName;
    }


}

