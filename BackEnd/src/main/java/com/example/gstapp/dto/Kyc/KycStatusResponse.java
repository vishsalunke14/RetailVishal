package com.example.gstapp.dto.Kyc;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class KycStatusResponse {
    private boolean aadhaarVerified;
    private boolean bankVerified;
    private boolean kycVerified;
    private String verificationStatus;
}
