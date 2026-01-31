package com.example.gstapp.model.authentication;

import com.example.gstapp.model.Kyc.kyc;
import com.example.gstapp.model.enums.Role;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import jakarta.persistence.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Getter
@Setter
@EntityListeners(AuditingEntityListener.class)
@NoArgsConstructor
@AllArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String username;

    @Column(nullable = false)
    private String password;

    @Column(unique = true, nullable = false)
    private String email;

    @Column(name = "logo_base64", columnDefinition = "TEXT")
    private String logoBase64;

    @Column(name = "logo_url", length = 500)
    private String logoUrl;


    @Column(name = "phone_number", length = 15)
    private String phoneNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Column(name = "business_name")
    private String businessName;

    // Merchant Profile Fields
    @Column(name = "gst_in")
    private String gstIn;

    @Column(name = "phone_number_2", length = 15)
    private String phoneNumber2;

    @Column(name = "business_address", length = 500)
    private String businessAddress;

    @Column(name = "pin-code", length = 10)
    private String pinCode;

    @Column(name = "business_description", length = 1000)
    private String businessDescription;

    @Column(name = "state", length = 100)
    private String state;

    @Column(name = "business_type", length = 100)
    private String businessType;

    @Column(name = "business_category", length = 100)
    private String businessCategory;

    @Column(name = "signature_base64", columnDefinition = "TEXT")
    private String signatureBase64;

    @Column(name = "signature_url", length = 500)
    private String signatureUrl;

    @CreatedDate
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    private String otp;

    private LocalDateTime otpExpiry;

    private boolean isVerified;

    @Column(name = "udaan_user_id", unique = true)
    private String udaanUserId;


    @OneToOne(mappedBy = "user", cascade = CascadeType.ALL)
    private kyc kyc;

}
