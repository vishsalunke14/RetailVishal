package com.example.gstapp.dto.transaction;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentRequestDTO {

    private String receiptNo;
    private LocalDate paymentDate;
    private BigDecimal receivedAmount; // For PaymentIn
    private BigDecimal paidAmount; // For PaymentOut
    private BigDecimal totalAmount; // For PaymentOut
    private Long supplierId;
    private Long customerId;
    private String partyName;
    private Long partyPhoneNumber;
    private String partyEmail;
    private String partyType; // "SUPPLIER" or "CUSTOMER"
    private byte[] image;

    @NotNull(message = "User ID is required")
    private Long userId;

}

