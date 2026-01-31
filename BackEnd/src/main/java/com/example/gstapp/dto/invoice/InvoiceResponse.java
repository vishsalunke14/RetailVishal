package com.example.gstapp.dto.invoice;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class InvoiceResponse {
    private Long id;
    private String invoiceNumber;
    private LocalDate invoiceDate;
    private String status;
    private BigDecimal totalAmount;
    private BigDecimal taxAmount;
    private BigDecimal grandTotal;
    private BigDecimal paidAmount;    // amount already paid
    private BigDecimal remainingAmount;
    private Long customerId;
    private String customerName;
    private String customerPhone;
    private List<InvoiceItemResponse> items;
    private List<String> zeroStockItems = new ArrayList<>();

	public InvoiceResponse() {
		super();
	}
	public InvoiceResponse(BigDecimal totalAmount, BigDecimal taxAmount, BigDecimal grandTotal) {
	    this.totalAmount = totalAmount;
	    this.taxAmount = taxAmount;
	    this.grandTotal = grandTotal;
	}

    public List<String> getZeroStockItems() {
        return zeroStockItems == null ? Collections.emptyList() : zeroStockItems;
    }

}
