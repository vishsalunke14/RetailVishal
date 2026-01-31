package com.example.gstapp.dto.purchase;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class PurchaseOrderDTO{

	    private Long id;
	    private Long supplierId; // Supplier relationship ID
	    private String partyName; // Supplier name (for backward compatibility, derived from supplier)
	    private LocalDate dueDate;
	    private BigDecimal totalAmount;
	    private BigDecimal advanceAmount;
	    private BigDecimal balanceDue;
	    private String paymentType; // CASH, CHEQUE, BANK
	    private String refNo;       // Reference number for cash/cheque/bank
	    private String description;
	    private String stateOfSupply;
	    private Long userId;
	    private List<PurchaseOrderItemDTO> items;

	}
