package com.example.gstapp.model.wallet;

import com.example.gstapp.model.enums.CreditRequestStatus;
import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import com.example.gstapp.model.authentication.User;

@Entity
@Table(name = "credit_requests")
@Getter
@Setter
public class CreditRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "request_number", unique = true, nullable = false, length = 50)
    private String requestNumber;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "requested_amount", precision = 15, scale = 2, nullable = false)
    private BigDecimal requestedAmount;

    @Column(name = "current_loan_amount", precision = 15, scale = 2)
    private BigDecimal currentLoanAmount;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private CreditRequestStatus status;

    @Column(name = "is_accepted")
    private Boolean isAccepted = false;

    @Column(name = "remarks", length = 500)
    private String remarks;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        if (this.status == null) {
            this.status = CreditRequestStatus.PENDING;
        }
        if (this.requestNumber == null) {
            this.requestNumber = generateRequestNumber();
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    private String generateRequestNumber() {
        return "REQ" + System.currentTimeMillis();
    }

    // Constructors
    public CreditRequest() {
    }

    public CreditRequest(User user, BigDecimal requestedAmount, BigDecimal currentLoanAmount) {
        this.user = user;
        this.requestedAmount = requestedAmount;
        this.currentLoanAmount = currentLoanAmount;
        this.status = CreditRequestStatus.PENDING;
        this.isAccepted = false;
    }

    public BigDecimal getRequestedAmount() {
        return requestedAmount != null ? requestedAmount : BigDecimal.ZERO;
    }

    public void setRequestedAmount(BigDecimal requestedAmount) {
        this.requestedAmount = requestedAmount != null ? requestedAmount : BigDecimal.ZERO;
    }

    public BigDecimal getCurrentLoanAmount() {
        return currentLoanAmount != null ? currentLoanAmount : BigDecimal.ZERO;
    }

    public void setCurrentLoanAmount(BigDecimal currentLoanAmount) {
        this.currentLoanAmount = currentLoanAmount != null ? currentLoanAmount : BigDecimal.ZERO;
    }

    public CreditRequestStatus getStatus() {
        return status != null ? status : CreditRequestStatus.PENDING;
    }

    public void setStatus(CreditRequestStatus status) {
        this.status = status;
        this.isAccepted = status == CreditRequestStatus.ACCEPTED;
    }

    // Convenience method to set status from String (for backward compatibility)
    public void setStatus(String statusString) {
        CreditRequestStatus statusEnum = CreditRequestStatus.fromString(statusString, CreditRequestStatus.PENDING);
        setStatus(statusEnum);
    }

    public Boolean getIsAccepted() {
        return isAccepted != null ? isAccepted : false;
    }

    public void setIsAccepted(Boolean isAccepted) {
        this.isAccepted = isAccepted != null ? isAccepted : false;
        if (Boolean.TRUE.equals(isAccepted)) {
            this.status = CreditRequestStatus.ACCEPTED;
        }
    }

}

