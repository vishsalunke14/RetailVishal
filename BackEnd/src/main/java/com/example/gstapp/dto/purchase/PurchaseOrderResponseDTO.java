package com.example.gstapp.dto.purchase;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Date;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseOrderResponseDTO {

    private Long id;
    private Long supplierId;
    private String supplierName;
    private String partyName;
    private LocalDate dueDate;
    private BigDecimal totalAmount;
    private BigDecimal advanceAmount;
    private BigDecimal balanceDue;
    private String paymentType;
    private String refNo;
    private String description;
    private String stateOfSupply;
    private Long userId;
    private List<PurchaseOrderItemResponseDTO> items;
    private Date createdAt;
    private Date updatedAt;

}

