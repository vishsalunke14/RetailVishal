package com.example.gstapp.dto.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SlowMovingItemsReportDTO {
    private Long itemId;
    private String itemName;
    private String itemCode;
    private Integer currentStock;
    private Integer quantitySold; // in last period
    private BigDecimal stockValue;
    private LocalDate lastSaleDate;
    private Long daysSinceLastSale;
    private String status; // SLOW_MOVING, NON_MOVING, OBSOLETE
}

