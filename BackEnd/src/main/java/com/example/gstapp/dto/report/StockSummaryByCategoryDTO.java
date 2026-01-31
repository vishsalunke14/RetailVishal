package com.example.gstapp.dto.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class StockSummaryByCategoryDTO {
    private String categoryName;
    private Integer itemCount;
    private Integer totalStock;
    private BigDecimal totalStockValue;
    private BigDecimal averageStockValue;
    private Integer lowStockItems;
    private Integer outOfStockItems;
}

