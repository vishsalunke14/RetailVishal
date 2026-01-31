package com.example.gstapp.dto.transaction;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseReturnRequestDTO {

    private String refNo;
    private String refPrefix;
    private Long purchaseInvoiceId;

    @NotBlank(message = "Supplier name is required")
    private String customerName; // Mapped to customerName property in entity for consistency, but means Supplier

    private String phoneNumber;
    private LocalDate invoiceDate;
    private String invoiceNo;
    private BigDecimal amount;
    private String reason;
    private String refundStatus; 
    private BigDecimal refundAmount;

    @NotNull(message = "Date is required")
    private LocalDate date;

    private Long userId;

    @NotNull(message = "Items are required")
    private List<PurchaseReturnItemRequestDTO> items;

}
