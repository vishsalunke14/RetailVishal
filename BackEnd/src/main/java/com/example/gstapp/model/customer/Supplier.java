package com.example.gstapp.model.customer;
import com.example.gstapp.model.authentication.User;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.math.BigDecimal;

@Entity
@Table(name = "suppliers")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Supplier {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false) // mandatory
    private String name;
    @Column(unique = true, nullable = false) // mandatory
    private String email;
    @Column(unique = true, nullable = false) // mandatory
    private String phone;

    private String address;

    @Column(length = 15)
    private String gstin;

    @Column(length = 50)
    private String state;

    @Column(length = 20)
    private String paymentStatus; // e.g., "pay" or "receive"

    @Column(precision = 15, scale = 2)
    private BigDecimal openingBalance;

    @Column(length = 40)
    private String gstType; // e.g., Unregistered/Consumer, Registered-Regular, Registered-Composite

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    public Supplier(String name, String phone, String email,String paymentStatus, BigDecimal openingBalance, User user) {
        this.name = name;
        this.phone = phone;
        this.paymentStatus = paymentStatus;
        this.openingBalance = openingBalance;
        this.user = user;
        this.email = email;
    }

}
