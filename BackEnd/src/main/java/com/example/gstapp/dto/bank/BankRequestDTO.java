package com.example.gstapp.dto.bank;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BankRequestDTO {

    @NotBlank(message = "Bank name is required")
    private String bankName;

    private BigDecimal openingBalance;
    private LocalDate openingDate;

}


