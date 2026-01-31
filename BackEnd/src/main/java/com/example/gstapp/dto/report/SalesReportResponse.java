package com.example.gstapp.dto.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.RequiredArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@AllArgsConstructor
@RequiredArgsConstructor
public class SalesReportResponse {

    private int noOfTransaction;
    private BigDecimal totalSale;
    private BigDecimal balanceDue;
    private List<SaleTransactionDTO> transactions;
}
