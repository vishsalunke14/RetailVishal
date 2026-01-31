package com.example.gstapp.dto.inventory;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LowStockDTO {

    private Long itemId;
    private String itemName;
    private Integer currentStock;
    private Integer minStockQuantity;

}
