package com.example.gstapp.model.wallet;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import com.example.gstapp.model.authentication.User;

@Entity
@Table(name = "business_wallet")
@Getter
@Setter
public class BussinessWallet {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "current_balance", precision = 15, scale = 2)
    private BigDecimal currentBalance = BigDecimal.ZERO;

    @Column(name = "amount", precision = 15, scale = 2)
    private BigDecimal amount = BigDecimal.ZERO;

    @Column(name = "loan_paid_amount", precision = 15, scale = 2)
    private BigDecimal loanPaidAmount = BigDecimal.ZERO;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    // Constructors
    public BussinessWallet() {
    }

    public BussinessWallet(User user, BigDecimal currentBalance, BigDecimal amount) {
        this.user = user;
        this.currentBalance = currentBalance;
        this.amount = amount;
    }

    public BigDecimal getCurrentBalance() {
        return currentBalance != null ? currentBalance : BigDecimal.ZERO;
    }

    public void setCurrentBalance(BigDecimal currentBalance) {
        this.currentBalance = currentBalance != null ? currentBalance : BigDecimal.ZERO;
    }

    public BigDecimal getAmount() {
        return amount != null ? amount : BigDecimal.ZERO;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount != null ? amount : BigDecimal.ZERO;
    }

    public BigDecimal getLoanPaidAmount() {
        return loanPaidAmount != null ? loanPaidAmount : BigDecimal.ZERO;
    }

    public void setLoanPaidAmount(BigDecimal loanPaidAmount) {
        this.loanPaidAmount = loanPaidAmount != null ? loanPaidAmount : BigDecimal.ZERO;
    }

}

