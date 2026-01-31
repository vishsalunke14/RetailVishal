package com.example.gstapp.model.transaction;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "delivery_challans")
@Getter
@Setter
public class DeliveryChallan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ref_no", length = 100)
    private String refNo; // Auto-generated: {PREFIX}-{NUMBER} (e.g., "DC-1")

    @Column(name = "ref_prefix", length = 20)
    private String refPrefix; // Auto-generated as "DC" if not provided

    @Column(name = "customer_name", nullable = false, length = 100)
    private String customerName;

    @Column(name = "amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal amount = BigDecimal.ZERO;

    @Column(name = "state_of_supply", length = 50)
    private String stateOfSupply;

    @Column(name = "description", length = 500)
    private String description;

    @Column(name = "image", columnDefinition = "BYTEA")
    @org.hibernate.annotations.JdbcTypeCode(org.hibernate.type.SqlTypes.BINARY)
    private byte[] image;

    @Column(name = "date", nullable = false)
    private LocalDate date;

    @Column(name = "due_date")
    private LocalDate dueDate;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @OneToMany(mappedBy = "deliveryChallan", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<DeliveryChallanItem> items = new ArrayList<>();

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

}

