package com.example.gstapp.dto.transaction;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class SaleReturnDTO {

    private Long id;
    private String refNo;
    private String refPrefix;
    private Long saleInvoiceId;
    private String customerName;
    private String phoneNumber;
    private LocalDate invoiceDate;
    private String invoiceNo;
    private BigDecimal amount; // TotalAmount
    private String reason;
    private String refundStatus; // "PENDING", "REFUNDED", "NOT_APPLICABLE"
    private BigDecimal refundAmount;
    private LocalDate date;
    private Long userId;
    private List<SaleReturnItemDTO> items;

}

