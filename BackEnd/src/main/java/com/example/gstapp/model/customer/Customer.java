package com.example.gstapp.model.customer;

import com.example.gstapp.model.authentication.User;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "customers")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Customer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    private String email;

    @Column(nullable = false)
    private String phone;

    private String address;

    @Column(length = 15)
    private String gstin;

    // Running balance of customer's outstanding amount (sum of invoice remaining amounts)
    private BigDecimal balance = BigDecimal.ZERO;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public Customer(String name, String phone, String email,BigDecimal balance, User user) {
        this.name = name;
        this.phone = phone;
        this.email = email;
        this.balance = balance;
        this.user = user;
    }

}
