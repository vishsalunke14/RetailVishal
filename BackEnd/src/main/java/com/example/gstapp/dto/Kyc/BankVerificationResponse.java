package com.example.gstapp.dto.Kyc;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class BankVerificationResponse {

    private String message;
    private boolean verified;
    private BankData data;

    @Data
    @AllArgsConstructor
    public static class BankData {
        private boolean account_exists;
        private String full_name;
        private Integer amount_deposited;
    }
}
