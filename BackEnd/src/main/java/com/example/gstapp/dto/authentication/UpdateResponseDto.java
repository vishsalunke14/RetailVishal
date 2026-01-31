package com.example.gstapp.dto.authentication;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateResponseDto {

    private String username;
    private String role;
    private Long id;
    private String email;
    private String phoneNumber;
    private String businessName;

    // Merchant Profile Fields
    private String gstin;
    private String phoneNumber2;
    private String businessAddress;
    private String pincode;
    private String businessDescription;
    private String state;
    private String businessType;
    private String businessCategory;

    // Signature
    private String signatureBase64;
    private String signatureUrl;

    // ✅ Logo (NEW)
    private String logoBase64;
    private String logoUrl;
}

