package com.example.gstapp.dto.Kyc;

import lombok.Data;

@Data
public class BankVerifyRequest{
    private String bankAccountNumber;
    private String ifscCode;
}
