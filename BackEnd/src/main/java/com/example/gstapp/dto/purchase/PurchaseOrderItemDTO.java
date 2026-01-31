package com.example.gstapp.dto.purchase;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class PurchaseOrderItemDTO {

	    private Long id;
	    private Long itemId;
	    private BigDecimal quantity;
	    private String unit;
	    private BigDecimal rate;
	    private Boolean taxIncluded;
	    private BigDecimal amount;

}
