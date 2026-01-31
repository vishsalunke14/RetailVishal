package com.example.gstapp.dto.transaction.showAll;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class AllTransactionsListDto {
    private String id;
    private LocalDate date;
    private String partyName;
    private String paymentMode;
    private BigDecimal amount;
    private BigDecimal balance;
}
