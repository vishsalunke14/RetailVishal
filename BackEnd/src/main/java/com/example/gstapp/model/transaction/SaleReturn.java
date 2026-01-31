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
@Table(name = "sale_returns")
@Getter
@Setter
public class SaleReturn {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ref_no", length = 100)
    private String refNo; // Auto-generated: {PREFIX}-{NUMBER} (e.g., "SR-1" or "CN-1" for Credit Note)

    @Column(name = "ref_prefix", length = 20)
    private String refPrefix; // Auto-generated as "SR" if not provided

    @Column(name = "sale_invoice_id")
    private Long saleInvoiceId; // Reference to the original sale invoice

    @Column(name = "customer_name", nullable = false, length = 100)
    private String customerName;

    @Column(name = "phone_number", length = 20)
    private String phoneNumber;

    @Column(name = "invoice_date")
    private LocalDate invoiceDate; // Date of the original invoice

    @Column(name = "invoice_no", length = 100)
    private String invoiceNo; // Reference number of the original invoice

    @Column(name = "amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal amount = BigDecimal.ZERO; // TotalAmount

    @Column(name = "reason", length = 500)
    private String reason; // Reason for return (damage, defect, wrong item, expiry, cancellation, etc.)

    @Column(name = "refund_status", length = 50)
    private String refundStatus; // "PENDING", "REFUNDED", "NOT_APPLICABLE"

    @Column(name = "refund_amount", precision = 15, scale = 2)
    private BigDecimal refundAmount = BigDecimal.ZERO; // Amount refunded to customer

    @Column(name = "date", nullable = false)
    private LocalDate date; // Return date

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @OneToMany(mappedBy = "saleReturn", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<SaleReturnItem> items = new ArrayList<>();

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

}

