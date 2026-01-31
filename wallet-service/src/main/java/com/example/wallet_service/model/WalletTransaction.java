package com.example.wallet_service.model;

import com.example.wallet_service.enums.TransactionType;
import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "wallet_transaction",
        indexes = {
                @Index(name = "idx_user_created", columnList = "userId,createdAt"),
                @Index(name = "idx_status", columnList = "status"),
                @Index(name = "idx_txnid", columnList = "txnId", unique = true)
        }
)
@Data
public class WalletTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String txnId;

    @Column(nullable = false, length = 100)
    private String orderId;

    @Column(nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TransactionType type;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal openingBalance = BigDecimal.ZERO;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal closingBalance = BigDecimal.ZERO;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(nullable = false, length = 50)
    private String source;

    @Column(length = 500)
    private String remarks;

    @Column(length = 50)
    private String gateway;

    @Column(length = 100)
    private String mihpayid; // PayU's internal transaction ID

    @Column(length = 20)
    private String paymentMode; // CC, DC, NB, UPI, WALLET

    @Column(length = 100)
    private String bankRefNum;

    @Column(length = 100)
    private String cardHash;

    @Column(columnDefinition = "TEXT")
    private String gatewayResponse; // Full PayU response JSON

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @Column
    private LocalDateTime completedAt;

    @PrePersist
    void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = createdAt;
        if (orderId == null) {
            orderId = "ORD-" + System.currentTimeMillis();
        }
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}

