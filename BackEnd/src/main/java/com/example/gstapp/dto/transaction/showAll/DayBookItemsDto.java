package com.example.gstapp.dto.transaction.showAll;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DayBookItemsDto {
    private String title;
    private String paymentType;
    private BigDecimal moneyIn;
    private BigDecimal moneyOut;
    private String time;
}
