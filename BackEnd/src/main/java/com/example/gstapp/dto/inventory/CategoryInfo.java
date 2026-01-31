package com.example.gstapp.dto.inventory;

import lombok.Data;
import com.example.gstapp.model.inventory.Category;

// Simple category info to avoid circular references
@Data
public class CategoryInfo {
    private Long id;
    private String name;
    private String description;

    public CategoryInfo() {}

    public CategoryInfo(Category category) {
        if (category != null) {
            this.id = category.getId();
            this.name = category.getName();
            this.description = category.getDescription();
        }
    }


}
