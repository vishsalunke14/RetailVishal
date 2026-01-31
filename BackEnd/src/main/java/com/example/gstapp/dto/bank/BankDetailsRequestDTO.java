package com.example.gstapp.dto.bank;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BankDetailsRequestDTO {

    @NotNull(message = "Bank ID is required")
    private Long bankId;

    @NotBlank(message = "Account number is required")
    private String accountNo;

    @NotBlank(message = "Account holder name is required")
    private String accountHolder;

    private String ifscCode;
    private String branchName;
    private String qrCode;

}


