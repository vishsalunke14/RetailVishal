package com.example.gstapp.dto.inventory;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StockTransactionsDto {

    private String id;

    // Values: "Opening stock", "Purchase", "Sales", "Stock Adjustment"
    private String type;

    private LocalDate date;

    private BigDecimal quantity;

    private BigDecimal amount;

}