package com.example.gstapp.dto.transaction;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class ItemResponseDTO {
    private Long id;
    private String name;
    private String code;
    private Integer quantity;
    private BigDecimal finalPrice;
    private BigDecimal purchasePrice;
    private String primaryUnit;
    private BigDecimal taxRate;
    private String hsnSacCode;
}