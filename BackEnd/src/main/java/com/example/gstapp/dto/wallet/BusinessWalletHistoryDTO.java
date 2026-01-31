package com.example.gstapp.dto.wallet;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Data
public class BusinessWalletHistoryDTO {
    private Long id;
    private Long userId;
    private String invoiceNumber;
    private LocalDate date;
    private LocalTime time;
    private BigDecimal commissionAmount;
    private BigDecimal totalAmountOfSale;
    private String transactionType;
    private LocalDateTime createdAt;

    // Constructors
    public BusinessWalletHistoryDTO() {
    }

    public BusinessWalletHistoryDTO(Long id, Long userId, String invoiceNumber, LocalDate date,
                                   LocalTime time, BigDecimal commissionAmount, BigDecimal totalAmountOfSale,
                                   String transactionType, LocalDateTime createdAt) {
        this.id = id;
        this.userId = userId;
        this.invoiceNumber = invoiceNumber;
        this.date = date;
        this.time = time;
        this.commissionAmount = commissionAmount;
        this.totalAmountOfSale = totalAmountOfSale;
        this.transactionType = transactionType;
        this.createdAt = createdAt;
    }

}

