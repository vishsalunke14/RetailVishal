package com.example.gstapp.model.transaction;

import com.example.gstapp.model.customer.Customer;
import com.example.gstapp.model.customer.Supplier;
import com.example.gstapp.model.authentication.User;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "payments_out")
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class PaymentOut {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String receiptNo;

    private LocalDate paymentDate;

    private BigDecimal paidAmount;

    private byte[] image;


    @ManyToOne
    @JoinColumn(name = "supplier_id")
    private Supplier supplier;

    @ManyToOne
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @ManyToOne
    @JoinColumn(name = "userId")
    private User user;

    private BigDecimal totalAmount;

    private String partyName;

    private Long partyPhoneNumber;

    private String partyEmail;

    private String partyType;

    private LocalDateTime createdAt = LocalDateTime.now();

}
