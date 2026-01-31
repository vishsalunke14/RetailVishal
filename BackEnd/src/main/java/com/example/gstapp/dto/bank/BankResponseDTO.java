package com.example.gstapp.dto.bank;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Date;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BankResponseDTO {

    private Long id;
    private String bankName;
    private BigDecimal openingBalance;
    private LocalDate openingDate;
    private List<BankDetailsResponseDTO> bankDetails;
    private Date createdAt;
    private Date updatedAt;

}


