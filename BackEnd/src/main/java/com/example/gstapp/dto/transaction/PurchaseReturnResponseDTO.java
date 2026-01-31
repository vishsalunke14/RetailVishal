package com.example.gstapp.dto.transaction;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseReturnResponseDTO {

    private Long id;
    private String refNo;
    private String refPrefix;
    private Long purchaseInvoiceId;
    private String customerName;
    private String phoneNumber;
    private LocalDate invoiceDate;
    private String invoiceNo;
    private BigDecimal amount;
    private String reason;
    private String refundStatus;
    private BigDecimal refundAmount;
    private LocalDate date;
    private Long userId;
    private List<PurchaseReturnItemResponseDTO> items;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

}
