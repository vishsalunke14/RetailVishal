package com.example.gstapp.dto.invoice;

import java.math.BigDecimal;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

@Data
@AllArgsConstructor
@Builder
public class InvoiceItemResponse {
    private String itemName;
    private BigDecimal quantity;
    private BigDecimal price;

    // Snapshot GST / HSN details for UI
    private String hsnCode;
    private BigDecimal gstRate;
    private String taxType;

    private BigDecimal taxableAmount;
    private BigDecimal cgstAmount;
    private BigDecimal sgstAmount;
    private BigDecimal igstAmount;
    private BigDecimal totalAmount;

    // Legacy single tax field for backward compatibility (total GST)
    private BigDecimal tax;

}
