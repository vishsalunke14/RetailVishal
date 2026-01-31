package com.example.gstapp.dto.transaction;

import lombok.Data;

@Data
public class CustomerInfoDTO {
    private Long id;
    private String name;
    private String phone;
    private String address;
    private String email;
    private String gstin;
}
