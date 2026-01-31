package com.example.gstapp.dto.transaction;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseResponseDTO {
    private Long id;
    private String billNo;
    private LocalDate purchaseDate;
    private CustomerResponseDTO customer;
    private List<ItemResponseDTO> items;
    private BigDecimal totalAmount;
}