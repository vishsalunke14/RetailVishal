package com.example.gstapp.dto.inventory;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InventoryRequestDTO {

    private Long itemId; // Optional for new items, required for existing items

    // Item fields (for creating new items)
    private String itemName;
    private String itemCode;
    private String category;
    private String hsnSacCode;
    private LocalDate expiryDate;
    private java.math.BigDecimal purchasePrice;
    private java.math.BigDecimal maximumRetailPrice;
    private java.math.BigDecimal salePrice;
    private String salePriceMode;
    private java.math.BigDecimal taxRate;
    private String taxType;
    private java.math.BigDecimal discountAmount;
    private java.math.BigDecimal discountPercentage;
    private String discountType;
    private String primaryUnit;
    private String secondaryUnit;
    private Integer quantity;

    // Inventory fields
    private Integer openingStock;
    private Integer currentStock;
    private LocalDate asOfDate;
    private Integer minStockQuantity;
    private Integer reorderLevel;
    private String itemLocation;
    private Boolean isActive;

    // userId is set automatically by the controller from JWT token, not required in request
    private Long userId;
    
    // For updateStock method
    private Boolean isSale; // true for sale, false for purchase

}

