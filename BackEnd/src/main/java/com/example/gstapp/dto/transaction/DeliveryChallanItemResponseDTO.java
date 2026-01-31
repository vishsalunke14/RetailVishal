package com.example.gstapp.dto.transaction;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeliveryChallanItemResponseDTO {

    private Long id;
    private Long itemId;
    private String itemName;
    private String itemCode;
    private BigDecimal quantity;
    private String unit;
    private BigDecimal rate;
    private Boolean taxIncluded;
    private BigDecimal amount;

}

