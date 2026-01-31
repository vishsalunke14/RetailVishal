package com.example.gstapp.dto.transaction;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class PaymentDTO {
    private String receiptNo;
    private String paymentDate;
    private String partyName;
    private String partyPhoneNumber;
    private String partyEmail;
    private BigDecimal amount;
    private BigDecimal totalAmount;
    private String partyType;
}
