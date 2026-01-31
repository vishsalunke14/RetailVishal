package com.example.gstapp.dto.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class StockValuationReportDTO {
    private Long itemId;
    private String itemName;
    private String itemCode;
    private String category;
    private Integer currentStock;
    private BigDecimal purchasePrice;
    private BigDecimal salePrice;
    private BigDecimal stockValue; // currentStock * purchasePrice
    private BigDecimal potentialSaleValue; // currentStock * salePrice
    private BigDecimal profitMargin; // potentialSaleValue - stockValue
    private String unit;
}

