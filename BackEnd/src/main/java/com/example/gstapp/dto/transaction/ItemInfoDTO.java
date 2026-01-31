package com.example.gstapp.dto.transaction;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class ItemInfoDTO {
    private Long id;
    private String name;
    private String code;
    private Integer quantity;
    private String primaryUnit;
    private BigDecimal purchasePrice;
    private BigDecimal salePrice;
    private String salePriceMode;
    private BigDecimal taxRate;
    private String taxType;
    private String hsnSacCode;
    private Long categoryId;
}