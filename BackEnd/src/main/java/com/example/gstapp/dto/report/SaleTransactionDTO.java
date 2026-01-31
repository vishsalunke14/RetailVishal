package com.example.gstapp.dto.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class SaleTransactionDTO {
    private Long id;
    private String customerName;
    private String refNo;
    private LocalDate date;
    private BigDecimal amount;
    private BigDecimal Balance;
    private String status;
}
