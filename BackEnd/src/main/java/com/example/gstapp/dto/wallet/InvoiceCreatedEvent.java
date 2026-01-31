package com.example.gstapp.dto.wallet;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InvoiceCreatedEvent {
    private Long invoiceId;
    private Long userId;
    private BigDecimal grandTotal;
    private String invoiceNumber;
}