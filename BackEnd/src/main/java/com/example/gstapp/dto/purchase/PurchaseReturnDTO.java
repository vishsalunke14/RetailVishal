package com.example.gstapp.dto.purchase;

import com.example.gstapp.dto.transaction.PurchaseReturnItemDTO;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class PurchaseReturnDTO {

    private Long id;
    private String refNo;
    private String refPrefix;
    private Long purchaseInvoiceId;
    private String customerName; // Supplier Name
    private String phoneNumber;
    private LocalDate invoiceDate;
    private String invoiceNo;
    private BigDecimal amount;
    private String reason;
    private String refundStatus;
    private BigDecimal refundAmount;
    private LocalDate date;
    private Long userId;
    private List<PurchaseReturnItemDTO> items;

}
