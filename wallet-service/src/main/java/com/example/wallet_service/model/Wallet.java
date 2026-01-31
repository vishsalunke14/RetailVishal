package com.example.wallet_service.model;

import jakarta.persistence.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "wallet",
        uniqueConstraints = {
                @UniqueConstraint(columnNames = "userId")
        }
)
@Data
public class Wallet {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * User ID coming from Retail Service
     * NEVER use FK across microservices
     */
    @Column(nullable = false)
    private Long userId;

    /**
     * Available wallet balance
     */
    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal balance = BigDecimal.ZERO;

    /**
     * Commission earned (0.05% of invoice total)
     * Populated when invoice is generated
     * NULL for loan EMI transactions
     */
    @Column(precision = 19, scale = 4)
    private BigDecimal commission;

    /**
     * Invoice ID from Retail Service
     * Populated when user generates invoice
     * NULL for loan EMI transactions
     */
    @Column
    private Long invoiceId;

    /**
     * Loan ID from Credit Loan table
     * Populated when EMI is debited
     * NULL for invoice transactions
     */
    @Column
    private Long loanId;

    /**
     * Installment number for EMI payment
     * Populated when EMI is debited
     * NULL for invoice transactions
     */
    @Column
    private Integer installmentNumber;

    /**
     * Audit fields
     */
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}

//package com.example.wallet_service.model;
//
//import jakarta.persistence.*;
//import lombok.Data;
//
//import java.math.BigDecimal;
//import java.time.LocalDateTime;
//
//@Entity
//@Table(
//        name = "wallet",
//        uniqueConstraints = {
//                @UniqueConstraint(columnNames = "userId")
//        }
//)
//@Data
//public class Wallet {
//
//    @Id
//    @GeneratedValue(strategy = GenerationType.IDENTITY)
//    private Long id;
//
//    /**
//     * User ID coming from Retail Service
//     * NEVER use FK across microservices
//     */
//    @Column(nullable = false)
//    private Long userId;
//
//    /**
//     * Available wallet balance
//     */
//    @Column(nullable = false, precision = 19, scale = 2)
//    private BigDecimal balance = BigDecimal.ZERO;
//
//    /**
//     * Audit fields
//     */
//    @Column(nullable = false, updatable = false)
//    private LocalDateTime createdAt;
//
//    @Column(nullable = false)
//    private LocalDateTime updatedAt;
//
//    @PrePersist
//    protected void onCreate() {
//        createdAt = LocalDateTime.now();
//        updatedAt = createdAt;
//    }
//
//    @PreUpdate
//    protected void onUpdate() {
//        updatedAt = LocalDateTime.now();
//    }
//}
