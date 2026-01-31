package com.example.gstapp.model.inventory;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Master HSN Code table - shared across all users
 * This table stores HSN codes with their corresponding tax rates
 * and is not user-specific
 */
@Entity
@Table(name = "hsn_master")
@Getter
@Setter
@NoArgsConstructor
public class HsnMaster {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "item_code", length = 50)
    private String itemCode;

    @Column(name = "item_name", columnDefinition = "TEXT")
    private String itemName;

    @Column(name = "item_type", length = 20)
    private String itemType;

    @Column(name = "hsn_code", length = 10)
    private String hsnCode;

    @Column(name = "tax_rate", precision = 5, scale = 2)
    private BigDecimal taxRate;

    @Column(name = "created_date", nullable = false, updatable = false)
    private LocalDateTime createdDate;

    @Column(name = "last_updated")
    private LocalDateTime lastUpdated;

    @PrePersist
    protected void onCreate() {
        createdDate = LocalDateTime.now();
        lastUpdated = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        lastUpdated = LocalDateTime.now();
    }

    public HsnMaster(String itemCode, String itemName, String itemType, String hsnCode, BigDecimal taxRate) {
        this.itemCode = itemCode;
        this.itemName = itemName;
        this.itemType = itemType;
        this.hsnCode = hsnCode;
        this.taxRate = taxRate;
    }
}

