package com.example.gstapp.model.wallet;

import com.example.gstapp.model.authentication.User;
import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "auto_pay")
@Getter
@Setter
public class AutoPay {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "top_up_amount", precision = 15, scale = 2, nullable = false)
    private BigDecimal topUpAmount;

    @Column(name = "trigger_amount", precision = 15, scale = 2, nullable = false)
    private BigDecimal triggerAmount;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    // Constructors
    public AutoPay() {
    }

    public AutoPay(User user, BigDecimal topUpAmount, BigDecimal triggerAmount) {
        this.user = user;
        this.topUpAmount = topUpAmount;
        this.triggerAmount = triggerAmount;
        this.isActive = true;
    }

    public BigDecimal getTopUpAmount() {
        return topUpAmount != null ? topUpAmount : BigDecimal.ZERO;
    }

    public void setTopUpAmount(BigDecimal topUpAmount) {
        this.topUpAmount = topUpAmount != null ? topUpAmount : BigDecimal.ZERO;
    }

    public BigDecimal getTriggerAmount() {
        return triggerAmount != null ? triggerAmount : BigDecimal.ZERO;
    }

    public void setTriggerAmount(BigDecimal triggerAmount) {
        this.triggerAmount = triggerAmount != null ? triggerAmount : BigDecimal.ZERO;
    }

    public Boolean getIsActive() {
        return isActive != null ? isActive : true;
    }

    public void setIsActive(Boolean isActive) {
        this.isActive = isActive != null ? isActive : true;
    }

}

