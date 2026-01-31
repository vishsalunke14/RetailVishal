package com.example.gstapp.dto.inventory;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Date;

import com.example.gstapp.model.inventory.Item;

@Data
public class ItemResponseDTO {

    private Long id;
    private String name;
    private String code;
    private CategoryInfo category;
    private String hsnSacCode;
    private LocalDate expiryDate;

    private BigDecimal purchasePrice;
    private BigDecimal MaximumRetailPrice;
    private BigDecimal salePrice;
    private String salePriceMode;

    private BigDecimal taxRate;
    private String taxType;

    private BigDecimal discountAmount;
    private BigDecimal discountPercentage;
    private String discountType;

    private String primaryUnit;
    private String secondaryUnit;
    private Integer quantity;

    private BigDecimal salePriceWithoutTax;
    private BigDecimal salePriceWithTax;
    private BigDecimal finalPrice;

    private Date createdDate;
    private Date lastUpdated;

    // --- Constructor from Entity ---
    public ItemResponseDTO(Item item) {
        this.id = item.getId();
        this.name = item.getName();
        this.code = item.getCode();
        this.category = new CategoryInfo(item.getCategory());
        this.hsnSacCode = item.getHsnSacCode();
        this.primaryUnit = item.getPrimaryUnit();
        this.secondaryUnit = item.getSecondaryUnit();
        this.expiryDate = item.getExpiryDate();
        this.purchasePrice = item.getPurchasePrice();
        this.MaximumRetailPrice = item.getMaximumRetailPrice();
        this.salePrice = item.getSalePrice();
        this.salePriceWithoutTax = item.getSalePriceWithoutTax();
        this.salePriceWithTax = item.getSalePriceWithTax();
        this.finalPrice = item.getFinalPrice();
        this.taxRate = item.getTaxRate();
        this.taxType = item.getTaxType();
        this.discountAmount = item.getDiscountAmount();
        this.discountPercentage = item.getDiscountPercentage();
        this.discountType = item.getDiscountType();
        this.createdDate = item.getCreatedDate();
        this.lastUpdated = item.getLastUpdated();
    }


}
