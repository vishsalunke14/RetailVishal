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
public class CustomerResponseDTO {

    private Long id;
    private String name;
    private String phone;
    private String email;
    private String address;
    private String gstin;
    private BigDecimal balance;
    private Long userId;
    private LocalDateTime createdAt;

}

