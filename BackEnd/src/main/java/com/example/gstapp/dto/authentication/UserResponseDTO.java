package com.example.gstapp.dto.authentication;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserResponseDTO {

    private Long id;
    private String username;
    private String email;
    private String phoneNumber;
    private String phoneNumber2;
    private String role;
    private String businessName;
    private String gstIn;
    private String businessAddress;
    private String pinCode;
    private String businessDescription;
    private String state;
    private String businessType;
    private String businessCategory;
    private String signatureBase64;
    private String signatureUrl;
    private LocalDateTime createdAt;

}

