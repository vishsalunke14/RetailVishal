package com.example.gstapp.mapper;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.stream.Collectors;

import com.example.gstapp.dto.invoice.InvoiceItemResponse;
import com.example.gstapp.dto.invoice.InvoiceResponse;
import com.example.gstapp.model.invoice.Invoice;

public class InvoiceMapper {

    public static InvoiceResponse toResponse(Invoice invoice) {
        BigDecimal totalAmount = invoice.getTotalAmount() != null ? invoice.getTotalAmount() : BigDecimal.ZERO;
        BigDecimal taxAmount = invoice.getTaxAmount() != null ? invoice.getTaxAmount() : BigDecimal.ZERO;
        BigDecimal grandTotal = invoice.getGrandTotal() != null ? invoice.getGrandTotal() : totalAmount.add(taxAmount);

        BigDecimal paidAmount = invoice.getPaidAmount() != null ? invoice.getPaidAmount() : BigDecimal.ZERO;
        BigDecimal remainingAmount = invoice.getRemainingAmount() != null 
                ? invoice.getRemainingAmount() 
                : grandTotal.subtract(paidAmount);

        return new InvoiceResponse(
                invoice.getId(),
                invoice.getInvoiceNumber(),
                invoice.getDate(),
                invoice.getStatus() != null ? invoice.getStatus() : "DRAFT",
                totalAmount,
                taxAmount,
                grandTotal,
                paidAmount,
                remainingAmount,
                invoice.getCustomer() != null ? invoice.getCustomer().getId() : null,
                invoice.getCustomer() != null ? invoice.getCustomer().getName() : null,
                invoice.getCustomer() != null ? invoice.getCustomer().getPhone() : null,
                invoice.getItems().stream()
                        .map(item -> InvoiceItemResponse.builder()
                                .itemName(item.getItem() != null ? item.getItem().getName() : item.getItemName())
                                .quantity(item.getQuantity())
                                .price(item.getPrice())
                                .hsnCode(item.getHsnCode())
                                .gstRate(item.getGstRate())
                                .taxType(item.getTaxType())
                                .taxableAmount(item.getTaxableAmount())
                                .cgstAmount(item.getCgstAmount())
                                .sgstAmount(item.getSgstAmount())
                                .igstAmount(item.getIgstAmount())
                                .totalAmount(item.getTotalAmount())
                                // legacy single tax amount
                                .tax(item.getTax())
                                .build()
                        )
                        .collect(Collectors.toList()),
                Collections.emptyList()
        );
    }
}
