package com.example.gstapp.dto.accounting;

import lombok.Data;

@Data
public class GstFilingDTO {

    private Long id;
    private Long userId;
    private String period;
    private Double totalSales;
    private Double totalTax;
    private String filingStatus;
}
