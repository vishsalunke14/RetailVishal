package com.example.gstapp.dto.inventory;

import lombok.Data;

@Data
public class ExistingInventoryDTO {

    private Long itemId;
    private Integer openingStock;
    private Integer currentStock;
    private Integer minStockQuantity;
    private Integer reorderLevel;
    private String itemLocation;
    private Long userId;
    private Boolean isActive;

}
