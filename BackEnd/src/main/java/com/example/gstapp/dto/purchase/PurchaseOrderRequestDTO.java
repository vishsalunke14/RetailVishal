package com.example.gstapp.dto.purchase;

import jakarta.validation.constraints.NotNull;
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
public class PurchaseOrderRequestDTO {

    @NotNull(message = "Supplier ID is required")
    private Long supplierId;

    private String partyName;
    private LocalDate dueDate;
    private BigDecimal totalAmount;
    private BigDecimal advanceAmount;
    private BigDecimal balanceDue;
    private String paymentType; // CASH, CHEQUE, BANK
    private String refNo;
    private String description;
    private String stateOfSupply;

    // userId is set automatically by the controller from JWT token, not required in request
    private Long userId;

    @NotNull(message = "Items are required")
    private List<PurchaseOrderItemRequestDTO> items;

}

