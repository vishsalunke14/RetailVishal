package com.example.gstapp.model.authentication;

import lombok.Getter;
import lombok.Setter;
import java.time.LocalDateTime;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

@Entity
@Getter
@Setter
public class PasswordResetToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String token;
    private String email;
    private LocalDateTime expiryDate;
    private Boolean emailSent = false; // Track if email was sent to prevent duplicates
    private LocalDateTime createdAt; // Track when token was created to prevent rapid duplicate requests

    // Default constructor for JPA
    public PasswordResetToken() {
    }

    // Constructor with fields
    public PasswordResetToken(String token, String email, LocalDateTime expiryDate) {
        this.token = token;
        this.email = email;
        this.expiryDate = expiryDate;
        this.createdAt = LocalDateTime.now();
        this.emailSent = false;
    }


}
