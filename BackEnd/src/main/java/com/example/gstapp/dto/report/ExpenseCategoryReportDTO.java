package com.example.gstapp.dto.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ExpenseCategoryReportDTO {
    private String categoryName;
    private Integer expenseCount;
    private BigDecimal totalAmount;
    private BigDecimal cashAmount;
    private BigDecimal chequeAmount;
    private BigDecimal averageAmount;
    private BigDecimal percentageOfTotal; // % of total expenses
}

