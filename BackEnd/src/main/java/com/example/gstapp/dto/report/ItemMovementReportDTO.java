package com.example.gstapp.dto.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ItemMovementReportDTO {
    private Long itemId;
    private String itemName;
    private String itemCode;
    private Integer openingStock;
    private Integer purchases;
    private Integer sales;
    private Integer returns;
    private Integer closingStock;
    private BigDecimal purchaseValue;
    private BigDecimal saleValue;
    private BigDecimal profit;
    private LocalDate reportDate;
}

