package com.example.gstapp.model.wallet;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import com.example.gstapp.model.authentication.User;

@Entity
@Table(name = "business_wallet_history")
@Getter
@Setter
public class BusinessWalletHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "invoice_number", length = 50)
    private String invoiceNumber;

    @Column(name = "date", nullable = false)
    private LocalDate date;

    @Column(name = "time", nullable = false)
    private LocalTime time;

    @Column(name = "commission_amount", precision = 15, scale = 2, nullable = false)
    private BigDecimal commissionAmount;

    @Column(name = "total_amount_of_sale", precision = 15, scale = 2)
    private BigDecimal totalAmountOfSale;

    @Column(name = "transaction_type", length = 50)
    private String transactionType; // e.g., "COMMISSION", "LOAN_PAYMENT", "TOP_UP"

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (this.date == null) {
            this.date = LocalDate.now();
        }
        if (this.time == null) {
            this.time = LocalTime.now();
        }
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }

    // Constructors
    public BusinessWalletHistory() {
    }

    public BusinessWalletHistory(User user, String invoiceNumber, BigDecimal commissionAmount,
                                BigDecimal totalAmountOfSale, String transactionType) {
        this.user = user;
        this.invoiceNumber = invoiceNumber;
        this.commissionAmount = commissionAmount;
        this.totalAmountOfSale = totalAmountOfSale;
        this.transactionType = transactionType;
        this.date = LocalDate.now();
        this.time = LocalTime.now();
    }

    public BigDecimal getCommissionAmount() {
        return commissionAmount != null ? commissionAmount : BigDecimal.ZERO;
    }

    public void setCommissionAmount(BigDecimal commissionAmount) {
        this.commissionAmount = commissionAmount != null ? commissionAmount : BigDecimal.ZERO;
    }

    public BigDecimal getTotalAmountOfSale() {
        return totalAmountOfSale != null ? totalAmountOfSale : BigDecimal.ZERO;
    }

    public void setTotalAmountOfSale(BigDecimal totalAmountOfSale) {
        this.totalAmountOfSale = totalAmountOfSale != null ? totalAmountOfSale : BigDecimal.ZERO;
    }

}

