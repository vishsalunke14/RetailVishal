package com.example.gstapp.dto.inventory.category;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CategoryResponseDTO {
    private Long id;

    private String name;

    private String description;

    private List<Long> itemIds; // Optional: only include IDs of items to avoid recursion

    // Helper method to get ID as int for frontend compatibility
    public int getIdAsInt() {
        return id != null ? id.intValue() : 0;
    }

}

