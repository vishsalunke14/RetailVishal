package com.example.gstapp.dto.bank;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class BankDTO {

    private Long id;
    private String bankName;
    private BigDecimal openingBalance;
    private LocalDate openingDate;

    // Constructors
    public BankDTO() {}

    public BankDTO(Long id, String bankName, BigDecimal openingBalance, LocalDate openingDate) {
        this.id = id;
        this.bankName = bankName;
        this.openingBalance = openingBalance;
        this.openingDate = openingDate;
    }
}

