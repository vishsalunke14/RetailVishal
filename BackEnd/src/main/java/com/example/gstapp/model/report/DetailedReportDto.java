package com.example.gstapp.model.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class DetailedReportDto {
    private String invoiceNo;
    private LocalDate date;
    private String customerName;
    private String customerPhoneNumber;
    private String customerEmail;
    private BigDecimal customerBalance;
    private BigDecimal totalAmount;
    private BigDecimal receivedAmount;
    private BigDecimal dueBalance;
    private String paymentType;
    private String supplyState;
    private String description;
    private List<ReportItemsDto> itemsDtoList;
}
