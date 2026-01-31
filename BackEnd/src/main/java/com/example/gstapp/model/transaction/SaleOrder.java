package com.example.gstapp.model.transaction;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "sale_orders")
@Getter
@Setter
public class SaleOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ref_no", length = 100)
    private String refNo; // Auto-generated: {PREFIX}-{NUMBER} (e.g., "SO-1")

    @Column(name = "ref_prefix", length = 20)
    private String refPrefix; // Auto-generated as "SO" if not provided

    @Column(name = "quotation_id")
    private Long quotationId; // Reference to the quotation this order was converted from

    @Column(name = "customer_name", nullable = false, length = 100)
    private String customerName;

    @Column(name = "phone_number", length = 20)
    private String phoneNumber;

    @Column(name = "customer_balance", precision = 15, scale = 2)
    private BigDecimal customerBalance;

    @Column(name = "amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal amount = BigDecimal.ZERO; // TotalAmount

    @Column(name = "advance_amount", precision = 15, scale = 2)
    private BigDecimal advanceAmount = BigDecimal.ZERO;

    @Column(name = "balance_due", precision = 15, scale = 2)
    private BigDecimal balanceDue = BigDecimal.ZERO;

    @Column(name = "payment_type", length = 50)
    private String paymentType;

    @Column(name = "state_of_supply", length = 50)
    private String stateOfSupply;

    @Column(name = "due_date")
    private LocalDate dueDate;

    @Column(name = "description", length = 500)
    private String description;

    @Column(name = "image", columnDefinition = "BYTEA")
    @org.hibernate.annotations.JdbcTypeCode(org.hibernate.type.SqlTypes.BINARY)
    private byte[] image;

    @Column(name = "date", nullable = false)
    private LocalDate date;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @OneToMany(mappedBy = "saleOrder", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<SaleOrderItem> items = new ArrayList<>();

    @Column(name = "created_at")
    private java.util.Date createdAt = new java.util.Date();

    @Column(name = "updated_at")
    private java.util.Date updatedAt = new java.util.Date();

}

