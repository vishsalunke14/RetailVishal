package com.example.gstapp.dto.bank;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BankDetailsResponseDTO {

    private Long id;
    private Long bankId;
    private String bankName;
    private String accountNo;
    private String accountHolder;
    private String ifscCode;
    private String branchName;
    private String qrCode;
    private Date createdAt;
    private Date updatedAt;

}


