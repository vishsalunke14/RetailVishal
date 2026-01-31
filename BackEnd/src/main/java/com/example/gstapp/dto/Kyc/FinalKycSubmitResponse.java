package com.example.gstapp.dto.Kyc;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class FinalKycSubmitResponse {
    private Long kycId;
    private boolean verified;
    private String status;
    private LocalDateTime verifiedAt;
}

