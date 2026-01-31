package com.example.gstapp.dto.customer;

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
public class SupplierResponseDTO {

    private Long id;
    private String name;
    private String email;
    private String phone;
    private String address;
    private String gstin;
    private String state;
    private String paymentStatus;
    private BigDecimal openingBalance;
    private String gstType;
    private Long userId;
    private LocalDateTime createdAt;

}

