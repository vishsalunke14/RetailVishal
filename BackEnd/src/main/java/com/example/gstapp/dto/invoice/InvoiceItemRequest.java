package com.example.gstapp.dto.invoice;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class InvoiceItemRequest {
	private Long invoiceItemId;
	private Long itemId;
	private String itemName;
	private String description;
    private BigDecimal quantity;
    private BigDecimal unitPrice;

    // --- Legacy tax fields (kept for backward compatibility) ---
    private BigDecimal taxRate;   // percentage (e.g. 18)
    private BigDecimal taxAmount; // total GST amount
    private BigDecimal total;     // line total (may be ignored in new flow)

    // --- New GST / HSN snapshot fields ---
    private String hsnCode;
    private BigDecimal gstRate;       // snapshot of GST % from item/HSN
    private String taxType;           // WITHOUT_TAX, TAX_EXCLUSIVE, TAX_INCLUSIVE

    private BigDecimal taxableAmount; // base amount before GST
    private BigDecimal cgstAmount;
    private BigDecimal sgstAmount;
    private BigDecimal igstAmount;
    private BigDecimal totalAmount;   // taxableAmount + cgst + sgst + igst

}
