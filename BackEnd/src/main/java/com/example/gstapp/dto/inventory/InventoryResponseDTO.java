package com.example.gstapp.dto.inventory;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.Date;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InventoryResponseDTO {

    private Long id;
    private Long itemId;
    private String itemName;
    private String itemCode;
    private Integer openingStock;
    private Integer currentStock;
    private LocalDate asOfDate;
    private Integer minStockQuantity;
    private Integer reorderLevel;
    private String itemLocation;
    private Boolean isActive;
    private Long userId;
    private Date createdDate;
    private Date lastUpdated;
    
    // Item-related fields
    private java.math.BigDecimal salePrice;
    private java.math.BigDecimal purchasePrice;
    private LocalDate expiryDate;
    private String category;
    private String hsnSacCode;
    private java.math.BigDecimal maximumRetailPrice;
    private String salePriceMode;
    private java.math.BigDecimal taxRate;
    private String taxType;
    private java.math.BigDecimal discountAmount;
    private java.math.BigDecimal discountPercentage;
    private String discountType;
    private String primaryUnit;
    private String secondaryUnit;
    private Integer quantity;

}

