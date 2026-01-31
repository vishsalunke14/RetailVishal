package com.example.gstapp.dto.report;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class ReportDTO {
    private BigDecimal totalIncome;
    private BigDecimal totalExpense;
    private BigDecimal netProfit;

}
