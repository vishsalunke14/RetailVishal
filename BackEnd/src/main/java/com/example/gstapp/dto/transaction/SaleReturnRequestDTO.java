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
public class SaleReturnRequestDTO {

    private String refNo;
    private String refPrefix;
    private Long saleInvoiceId;

    @NotBlank(message = "Customer name is required")
    private String customerName;

    private String phoneNumber;
    private LocalDate invoiceDate;
    private String invoiceNo;
    private BigDecimal amount;
    private String reason;
    private String refundStatus; // "PENDING", "REFUNDED", "NOT_APPLICABLE"
    private BigDecimal refundAmount;

    @NotNull(message = "Date is required")
    private LocalDate date;

    // userId is set automatically by the controller from JWT token, not required in request
    private Long userId;

    @NotNull(message = "Items are required")
    private List<SaleReturnItemRequestDTO> items;

}

