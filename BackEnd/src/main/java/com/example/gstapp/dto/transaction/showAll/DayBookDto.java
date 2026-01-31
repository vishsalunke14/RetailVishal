package com.example.gstapp.dto.transaction.showAll;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DayBookDto {
    private BigDecimal totalAmount;
    private BigDecimal moneyIn;
    private BigDecimal moneyOut;
    private List<DayBookItemsDto> dayBookItemsList;
}
