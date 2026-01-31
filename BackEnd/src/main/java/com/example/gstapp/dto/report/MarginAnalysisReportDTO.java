package com.example.gstapp.dto.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MarginAnalysisReportDTO {
    private Long itemId;
    private String itemName;
    private String itemCode;
    private BigDecimal purchasePrice;
    private BigDecimal salePrice;
    private BigDecimal marginAmount; // salePrice - purchasePrice
    private BigDecimal marginPercentage; // (marginAmount / purchasePrice) * 100
    private Integer quantitySold;
    private BigDecimal totalMargin;
    private String category;
}

