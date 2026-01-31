package com.example.gstapp.dto.transaction;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class PurchaseReturnItemDTO {

    private Long id;
    private String itemName;
    private BigDecimal quantity;
    private String unit;
    private BigDecimal rate;
    private Boolean taxIncluded;
    private BigDecimal amount;
    private String description;
    private byte[] image;
    private byte[] document;

}
