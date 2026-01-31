package com.example.gstapp.dto.invoice;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class InvoiceItemDTO {

    private Long id;       // item line id
    private Long itemId;// reference to the "Item" entity
    private String itemName;
    private BigDecimal quantity;
    private BigDecimal price;
    private BigDecimal tax;
}
