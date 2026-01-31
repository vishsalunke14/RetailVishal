package com.example.gstapp.dto.authentication;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserRequestDTO {

    @NotBlank(message = "Username is required")
    private String username;

    private String password; // Optional for updates

    @NotBlank(message = "Email is required")
    @Email(message = "Email should be valid")
    private String email;

    private String phoneNumber;
    private String phoneNumber2;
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

}

