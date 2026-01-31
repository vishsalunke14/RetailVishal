package com.example.gstapp.dto.inventory;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class ItemDetailsDTO {
    private LocalDate date;
    private Long itemId;
    private String itemName;
    private BigDecimal saleQty;
    private BigDecimal purchaseQty;
    private BigDecimal adjustQty;
    private BigDecimal closingQty;

    public ItemDetailsDTO() {
        this.saleQty = BigDecimal.ZERO;
        this.purchaseQty = BigDecimal.ZERO;
        this.adjustQty = BigDecimal.ZERO;
        this.closingQty = BigDecimal.ZERO;
    }

    public ItemDetailsDTO(LocalDate date, Long itemId, String itemName) {
        this.date = date;
        this.itemId = itemId;
        this.itemName = itemName;
        this.saleQty = BigDecimal.ZERO;
        this.purchaseQty = BigDecimal.ZERO;
        this.adjustQty = BigDecimal.ZERO;
        this.closingQty = BigDecimal.ZERO;
    }

}

