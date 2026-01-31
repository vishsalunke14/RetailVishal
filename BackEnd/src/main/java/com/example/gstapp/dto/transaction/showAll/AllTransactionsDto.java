package com.example.gstapp.dto.transaction.showAll;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class AllTransactionsDto {
    private Long noOfTxns;
    private BigDecimal totalAmount;
    private BigDecimal balanceDue;
    private List<AllTransactionsListDto> transactions;
}
