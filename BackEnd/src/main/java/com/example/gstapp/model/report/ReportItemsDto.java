package com.example.gstapp.model.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ReportItemsDto {
    private String itemName;
    private BigDecimal quantity;
    private BigDecimal perItemPrice;
    private BigDecimal tax;
    private BigDecimal discount;
}
