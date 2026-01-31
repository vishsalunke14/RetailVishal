package com.example.gstapp.dto.inventory;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class HomePageDTO {

    private String itemName;
    private BigDecimal salePrice;
    private BigDecimal purchasePrice;
    private Integer currentStock;

    public HomePageDTO() {}

    public HomePageDTO(String itemName, BigDecimal salePrice, BigDecimal purchasePrice, Integer currentStock) {
        this.itemName = itemName;
        this.salePrice = salePrice;
        this.purchasePrice = purchasePrice;
        this.currentStock = currentStock;
    }

}
