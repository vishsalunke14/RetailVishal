package com.example.gstapp.dto.Kyc;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class AadhaarOtpGenerateResponse {
    private String requestId;
    private boolean otpSent;
    private int expiresInSeconds; // usually 180
}
