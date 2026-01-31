package com.example.gstapp.dto.Kyc;

import lombok.Data;

@Data
public class AadhaarOtpVerifyRequest {
    private String requestId;
    private String otp;
}
