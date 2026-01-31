package com.example.gstapp.dto.inventory;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HsnMasterDTO {

    private Long id;
    private String itemCode;
    private String itemName;
    private String itemType;
    private String hsnCode;
    private BigDecimal taxRate;
    private LocalDateTime createdDate;
    private LocalDateTime lastUpdated;
}

