package com.example.gstapp.dto.transaction;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentResponseDTO {

    private Long id;
    private String receiptNo;
    private LocalDate paymentDate;
    private BigDecimal receivedAmount; // For PaymentIn
    private BigDecimal paidAmount; // For PaymentOut
    private BigDecimal totalAmount; // For PaymentOut
    private Long supplierId;
    private String supplierName;
    private Long customerId;
    private String customerName;
    private String partyName;
    private Long partyPhoneNumber;
    private String partyEmail;
    private String partyType;
    private byte[] image;
    private Long userId;
    private LocalDateTime createdAt;

}

