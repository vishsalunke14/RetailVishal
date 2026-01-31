package com.example.gstapp.model.Kyc;

import com.example.gstapp.model.authentication.User;
import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "kyc", uniqueConstraints = {
        @UniqueConstraint(columnNames = "user_id"),
        @UniqueConstraint(columnNames = "aadhaar_number")
})
@Data
public class kyc {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /* ================== USER ================== */

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, foreignKey = @ForeignKey(name = "fk_kyc_user"))
    @com.fasterxml.jackson.annotation.JsonIgnore
    private User user;

    /* ================== AADHAAR ================== */

    @Column(name = "aadhaar_number", length = 12)
    private String aadhaarNumber;

    @Column(name = "aadhaar_verified")
    private Boolean aadhaarVerified;

    @Column(name = "aadhaar_otp_sent")
    private Boolean aadhaarOtpSent;

    @Column(name = "aadhaar_otp_expires_at")
    private LocalDateTime aadhaarOtpExpiresAt;

    @Column(name = "aadhaar_request_id")
    private String aadhaarRequestId;

    @Column(name = "aadhaar_full_name")
    private String aadhaarFullName;

    @Column(name = "aadhaar_dob")
    private LocalDate aadhaarDob;

    @Column(name = "aadhaar_gender", length = 1)
    private String aadhaarGender;

    @Column(name = "aadhaar_zip", length = 6)
    private String aadhaarZip;

    @Column(name = "aadhaar_care_of")
    private String aadhaarCareOf;

    @Column(name = "aadhaar_share_code", length = 4)
    private String aadhaarShareCode;

    @Column(columnDefinition = "TEXT")
    private String aadhaarAddress; // JSON

    @Column(name = "aadhaar_profile_image_b64", columnDefinition = "TEXT")
    private String aadhaarProfileImageB64;

    @Column(columnDefinition = "TEXT")
    private String aadhaarZipDataUrl;

    @Column(columnDefinition = "TEXT")
    private String aadhaarRawXmlUrl;

    @Column(columnDefinition = "TEXT")
    private String aadhaarVerificationResponse; // full API response JSON

    /* ================== PAN ================== */

    private Boolean panVerified;

    private String panFullName;

    private String panClientId;

    private Double panNameSimilarity;

    @Column(columnDefinition = "TEXT")
    private String panVerificationResponse;

    /* ================== BANK ================== */

    @Column(name = "bank_account_number")
    private String bankAccountNumber;

    @Column(name = "ifsc_code")
    private String ifscCode;

    private Boolean bankVerified;

    private Boolean bankAccountExists;

    private String bankFullName;

    private Double bankAmountDeposited;

    private String bankClientId;

    @Column(columnDefinition = "TEXT")
    private String bankVerificationResponse;

    /* ================== FINAL KYC ================== */

    private Boolean verified;

    private String verificationStatus;

    @Column(columnDefinition = "TEXT")
    private String verificationResponse;

    private String rejectionReason;

    private String quickekycReferenceId;

    private LocalDateTime submittedAt;

    private LocalDateTime verifiedAt;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public boolean isAadhaarVerified() {
        return aadhaarVerified != null && aadhaarVerified;
    }

    public boolean isBankVerified() {
        return bankVerified != null && bankVerified;
    }
}
