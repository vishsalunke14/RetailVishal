package com.example.gstapp.dto.inventory;

import lombok.Data;
	import java.time.LocalDate;
	import java.math.BigDecimal;
	import jakarta.validation.constraints.NotNull;

	@Data
public class ItemRequestDTO {

	    private String name;
	    private String code;           // Barcode / item code
	    private String category;
	    private String hsnSacCode;

	    @NotNull(message = "expiry date is required")
	    private LocalDate expiryDate;

	    @NotNull(message = "Purchase price is required")
	    private BigDecimal purchasePrice;

		private BigDecimal MaximumRetailPrice;

	    // Sale price input
	    @NotNull(message = "Sale price is required")
	    private BigDecimal salePrice;

	    @NotNull(message = "Sale price mode is required")
	    private String salePriceMode; // "WITH_TAX" or "WITHOUT_TAX"

	    private BigDecimal taxRate;
	    private String taxType;

	    private BigDecimal discountAmount;
	    private BigDecimal discountPercentage;
	    private String discountType;      // "AMOUNT" or "PERCENTAGE"

	    private String primaryUnit;
	    private String secondaryUnit;
	    private Integer quantity = 1;


}
