package com.example.gstapp.dto.transaction;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CustomerResponseDTO {
    private Long id;
    private String name;
    private String phone;
    private String email;
}