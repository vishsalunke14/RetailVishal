package com.example.gstapp.dto.report;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class SalesReportRequest {

    private LocalDate startDate;
    private LocalDate endDate;
    private String transactionType;
    private String partyFilter;
}
