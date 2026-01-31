package com.example.gstapp.model.inventory;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;

@Entity
@Table(name = "items")
@Getter
@Setter
public class Item {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)

    @JsonIgnoreProperties({"items", "password"})
    private com.example.gstapp.model.authentication.User user;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(length = 50)
    private String code;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    @JsonIgnoreProperties("items")
    private com.example.gstapp.model.inventory.Category category;

    @Column(name = "hsn_sac_code", length = 10)
    private String hsnSacCode;

    @Column()
    private LocalDate expiryDate;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal purchasePrice;

    @Column(precision = 15, scale = 2)
    private BigDecimal MaximumRetailPrice;

    // --- Sale price fields ---
    @Column(precision = 15, scale = 2)
    private BigDecimal salePrice;

    private String salePriceMode; // WITH_TAX or WITHOUT_TAX

    // --- Tax fields ---
    @Column(precision = 5, scale = 2)
    private BigDecimal taxRate;

    private String taxType;

    // --- Discount fields ---
    @Column(precision = 15, scale = 2)
    private BigDecimal discountAmount;

    @Column(precision = 5, scale = 2)
    private BigDecimal discountPercentage;

    private String discountType; // AMOUNT or PERCENTAGE

    // --- Units ---
    private String primaryUnit;
    private String secondaryUnit;

    @Column(nullable = false)
    private Integer quantity = 1;

    @Temporal(TemporalType.TIMESTAMP)
    private Date createdDate;

    @Temporal(TemporalType.TIMESTAMP)
    private Date lastUpdated;

    @OneToMany(mappedBy = "item", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Inventory> inventories = new ArrayList<>();

    @Column(name = "final_price", precision = 15, scale = 2)
    private BigDecimal finalPrice;

    // --- Lifecycle callback ---
    @PrePersist
    @PreUpdate
    public void calculatePrices() {

        BigDecimal basePrice = (purchasePrice != null && purchasePrice.compareTo(BigDecimal.ZERO) > 0)
                ? purchasePrice
                : (salePrice != null ? salePrice : BigDecimal.ZERO);

        BigDecimal rate = (taxRate != null ? taxRate : BigDecimal.ZERO);
        BigDecimal discAmt = (discountAmount != null ? discountAmount : BigDecimal.ZERO);
        BigDecimal discPct = (discountPercentage != null ? discountPercentage : BigDecimal.ZERO);
        int qty = (quantity != null && quantity > 0) ? quantity : 1;

        BigDecimal hundred = new BigDecimal("100");


        BigDecimal subtotal = basePrice.multiply(new BigDecimal(qty));



        BigDecimal discount = BigDecimal.ZERO;
        if ("AMOUNT".equalsIgnoreCase(discountType)) {
            discount = discAmt.min(subtotal);
        } else if ("PERCENTAGE".equalsIgnoreCase(discountType)) {
            discount = subtotal.multiply(discPct.divide(hundred, 4, RoundingMode.HALF_UP));
        }


        BigDecimal taxableAmount = subtotal.subtract(discount).max(BigDecimal.ZERO);



        BigDecimal taxAmount = taxableAmount.multiply(rate.divide(hundred, 4, RoundingMode.HALF_UP));


        // ⭐ Step 4: Final total = taxable amount + tax
        BigDecimal finalTotal = taxableAmount.add(taxAmount);
        this.finalPrice = finalTotal.setScale(2, RoundingMode.HALF_UP);

        // --- Audit fields ---
        if (createdDate == null) {
            createdDate = new Date();
        }
        lastUpdated = new Date();
    }

    // --- Helper methods ---
    public BigDecimal getSalePriceWithoutTax() {
        if (salePrice == null) return BigDecimal.ZERO;
        BigDecimal tr = (taxRate != null ? taxRate : BigDecimal.ZERO);
        if ("WITH_TAX".equalsIgnoreCase(salePriceMode)) {
            return salePrice.divide(
                    BigDecimal.ONE.add(tr.divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP)),
                    2,
                    RoundingMode.HALF_UP
            );
        }
        return salePrice;
    }

    public BigDecimal getSalePriceWithTax() {
        if (salePrice == null) return BigDecimal.ZERO;
        BigDecimal tr = (taxRate != null ? taxRate : BigDecimal.ZERO);
        if ("WITH_TAX".equalsIgnoreCase(salePriceMode)) {
            return salePrice;
        }
        return salePrice.multiply(
                BigDecimal.ONE.add(tr.divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP))
        );
    }
}