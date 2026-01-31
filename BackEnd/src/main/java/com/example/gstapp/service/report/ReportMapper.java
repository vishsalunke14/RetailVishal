package com.example.gstapp.service.report;

import com.example.gstapp.model.invoice.Invoice;
import com.example.gstapp.model.invoice.InvoiceItem;
import com.example.gstapp.model.report.DetailedReportDto;
import com.example.gstapp.model.report.ReportItemsDto;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

@Component
public class ReportMapper {

    public DetailedReportDto toDetailedReportDto(Invoice invoice) {
        // Map Items
        List<ReportItemsDto> itemDtos = Optional.ofNullable(invoice.getItems())
                .orElse(Collections.emptyList())
                .stream()
                .map(this::toReportItemsDto)
                .toList();

        // Handle Null Customer safely
        boolean hasCustomer = (invoice.getCustomer() != null);

        return new DetailedReportDto(
                invoice.getInvoiceNumber(),
                invoice.getDate(),
                hasCustomer ? invoice.getCustomer().getName() : "Unknown",
                hasCustomer ? invoice.getCustomer().getPhone() : "N/A",
                hasCustomer ? invoice.getCustomer().getEmail() : "N/A",
                hasCustomer ? invoice.getCustomer().getBalance() : BigDecimal.ZERO,
                invoice.getGrandTotal(),
                invoice.getPaidAmount(),
                invoice.getRemainingAmount(),
                invoice.getStatus(),
                invoice.getSupplyState(),
                invoice.getDescription(),
                itemDtos
        );
    }

    private ReportItemsDto toReportItemsDto(InvoiceItem item) {
        BigDecimal discount = BigDecimal.ZERO;

        if (item.getItem() != null) {
            discount = "AMOUNT".equalsIgnoreCase(item.getItem().getDiscountType())
                    ? item.getItem().getDiscountAmount()
                    : item.getItem().getDiscountPercentage();
        }

        return new ReportItemsDto(
                item.getItemName(),
                item.getQuantity(),
                item.getPrice(),
                item.getTax(),
                discount
        );
    }
}