package com.example.gstapp.dto.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TopSellingItemsReportDTO {
    private Long itemId;
    private String itemName;
    private String itemCode;
    private Integer totalQuantitySold;
    private BigDecimal totalSaleValue;
    private BigDecimal averageSalePrice;
    private Integer transactionCount;
    private BigDecimal profitMargin;
    private Integer rank;
}

