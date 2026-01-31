package com.example.gstapp.dto.inventory;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class ItemWiseProfitLossDTO {

    private Long itemId;
    private String itemName;
    private BigDecimal profitLoss;
    private BigDecimal totalRevenue;
    private BigDecimal totalCost;
    private BigDecimal totalQuantitySold;

    public ItemWiseProfitLossDTO() {}

    public ItemWiseProfitLossDTO(Long itemId, String itemName, BigDecimal profitLoss,
                                 BigDecimal totalRevenue, BigDecimal totalCost, BigDecimal totalQuantitySold) {
        this.itemId = itemId;
        this.itemName = itemName;
        this.profitLoss = profitLoss;
        this.totalRevenue = totalRevenue;
        this.totalCost = totalCost;
        this.totalQuantitySold = totalQuantitySold;
    }

}

