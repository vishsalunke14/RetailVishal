package com.example.gstapp.model.invoice;

import com.example.gstapp.model.authentication.User;
import com.example.gstapp.model.customer.Customer;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "invoices")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Invoice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 50)
    private String invoiceNumber;

    @ManyToOne
    @JoinColumn(name = "customer_id")
    private Customer customer;

    private LocalDate date;

    private BigDecimal totalAmount;

    private BigDecimal taxAmount;

    private BigDecimal paidAmount;

    private BigDecimal remainingAmount;

    @Column
    private String status;

    @Column(name = "grand_total")
    @Builder.Default
    private BigDecimal grandTotal = BigDecimal.ZERO;

    @Column
    private String eInvoiceJson;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @OneToMany(mappedBy = "invoice", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<InvoiceItem> items = new ArrayList<>();

    @Column(updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    private String supplyState;

    private String description;

    public String geteInvoiceJson() {
        return eInvoiceJson;
    }

    public void seteInvoiceJson(String eInvoiceJson) {
        this.eInvoiceJson = eInvoiceJson;
    }

}
