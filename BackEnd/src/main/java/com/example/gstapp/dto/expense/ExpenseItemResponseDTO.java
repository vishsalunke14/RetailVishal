package com.example.gstapp.dto.expense;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExpenseItemResponseDTO {

    private Long id;
    private String itemName;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

}

