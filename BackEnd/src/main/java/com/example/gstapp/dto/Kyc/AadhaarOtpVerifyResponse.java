package com.example.gstapp.dto.Kyc;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class AadhaarOtpVerifyResponse {
    private boolean verified;
    private String fullName;
    private LocalDate dateOfBirth;
    private String gender;
    private String zipCode;
}

