package com.example.gstapp.dto.inventory;

import lombok.Data;
import java.time.LocalDate;
import java.util.Date;
import java.math.BigDecimal;

@Data
public class InventoryDTO {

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

//    private User user;
    private Long userId;

    private Date createdDate;
    private Date lastUpdated;

    private BigDecimal salePrice;
    private BigDecimal purchasePrice;
    private LocalDate expiryDate;

    // Additional item fields
    private String category;
    private String hsnSacCode;
    private BigDecimal maximumRetailPrice;
    private String salePriceMode; // WITH_TAX or WITHOUT_TAX
    private BigDecimal taxRate;
    private String taxType;
    private BigDecimal discountAmount;
    private BigDecimal discountPercentage;
    private String discountType; // AMOUNT or PERCENTAGE
    private String primaryUnit;
    private String secondaryUnit;
    private Integer quantity;

    // ---------------- Constructors ----------------

    public InventoryDTO() {}

    public InventoryDTO(Long id, Long itemId, String itemName, String itemCode,
                        Integer openingStock, Integer currentStock, LocalDate asOfDate,
                        Integer minStockQuantity, Integer reorderLevel, String itemLocation,
                        Boolean isActive, Long userId, Date createdDate, Date lastUpdated,
                        BigDecimal salePrice, BigDecimal purchasePrice, LocalDate expiryDate) {
        this.id = id;
        this.itemId = itemId;
        this.itemName = itemName;
        this.itemCode = itemCode;
        this.openingStock = openingStock;
        this.currentStock = currentStock;
        this.asOfDate = asOfDate;
        this.minStockQuantity = minStockQuantity;
        this.reorderLevel = reorderLevel;
        this.itemLocation = itemLocation;
        this.isActive = isActive;
        this.userId = userId;
        this.createdDate = createdDate;
        this.lastUpdated = lastUpdated;
        this.salePrice = salePrice;
        this.purchasePrice = purchasePrice;
        this.expiryDate = expiryDate;
    }


}
