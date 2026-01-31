package com.example.gstapp.model.transaction;

import com.example.gstapp.model.customer.Customer;
import com.example.gstapp.model.customer.Supplier;
import com.example.gstapp.model.authentication.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "payments_in")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentIn {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String receiptNo;

    private LocalDate paymentDate;

    private BigDecimal receivedAmount;

    private byte[] image;

    @ManyToOne
    @JoinColumn(name = "supplier_id")
    private Supplier supplier;

    @ManyToOne
    @JoinColumn(name = "customer_id")
    private Customer customer;

    private String partyName;

    private Long partyPhoneNumber;

    @ManyToOne
    @JoinColumn(name = "userId")
    private User user;

    private String partyType;

    private LocalDateTime createdAt = LocalDateTime.now();

}
