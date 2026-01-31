package com.example.wallet_service.model;

import com.example.wallet_service.enums.InstallmentStatus;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "loan_installments")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoanInstallment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "loan_id", nullable = false)
    private CreditLoan loan;

    @Column(nullable = false)
    private Integer installmentNumber;

    @Column(name = "emi_amount", nullable = false)
    private BigDecimal emiAmount;

    @Column(nullable = false)
    private LocalDate dueDate;

    @Column(nullable = false)
    private LocalDate paidDate;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private InstallmentStatus status; // PENDING, PAID, OVERDUE
}
