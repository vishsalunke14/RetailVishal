package com.example.gstapp.dto.inventory;

import lombok.Data;
import com.example.gstapp.model.inventory.Item;
import java.math.BigDecimal;

@Data
public class ItemPriceSummaryDTO {

    private String name;
    private BigDecimal salePriceWithoutTax;
    private BigDecimal salePriceWithTax;
    private BigDecimal finalPrice;

    // --- Constructor from Entity ---
    public ItemPriceSummaryDTO(Item item) {
        this.name = item.getName();
        this.salePriceWithoutTax = item.getSalePriceWithoutTax();
        this.salePriceWithTax = item.getSalePriceWithTax();
        this.finalPrice = item.getFinalPrice();
    }


}
