package com.example.gstapp.dto.bank;

import lombok.Data;

@Data
public class BankDetailsDTO {

    private Long id;
    private Long bankId;
    private String accountNo;
    private String accountHolder;
    private String ifscCode;
    private String branchName;
    private String qrCode;

    // Constructors
    public BankDetailsDTO() {}

    public BankDetailsDTO(Long id, Long bankId, String accountNo, String accountHolder, String ifscCode, String branchName, String qrCode) {
        this.id = id;
        this.bankId = bankId;
        this.accountNo = accountNo;
        this.accountHolder = accountHolder;
        this.ifscCode = ifscCode;
        this.branchName = branchName;
        this.qrCode = qrCode;
    }
}

