package com.example.gstapp.model.authentication;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Entity to track email rate limits per email address
 * Prevents email abuse and spam
 */
@Entity
@Table(name = "email_rate_limits", indexes = {
    @Index(name = "idx_email", columnList = "email")
})
@Getter
@Setter
@NoArgsConstructor
public class EmailRateLimit {

    @Id
    @Column(nullable = false, length = 255)
    private String email;

    @Column(nullable = false)
    private int hourlyCount = 0;

    @Column
    private LocalDateTime hourlyResetTime;

    @Column(nullable = false)
    private int dailyCount = 0;

    @Column
    private LocalDate dailyResetDate;

    @Column
    private LocalDateTime lastEmailSent;

    public EmailRateLimit(String email) {
        this.email = email;
        this.hourlyCount = 0;
        this.dailyCount = 0;
        this.hourlyResetTime = LocalDateTime.now();
        this.dailyResetDate = LocalDate.now();
        this.lastEmailSent = LocalDateTime.now();
    }

    /**
     * Increment counters and reset if period changed
     */
    public void increment() {
        LocalDateTime now = LocalDateTime.now();
        LocalDate today = LocalDate.now();

        // Reset hourly count if hour changed
        if (hourlyResetTime == null || 
            hourlyResetTime.isBefore(now.minusHours(1))) {
            hourlyCount = 0;
            hourlyResetTime = now;
        }

        // Reset daily count if day changed
        if (dailyResetDate == null || 
            !dailyResetDate.equals(today)) {
            dailyCount = 0;
            dailyResetDate = today;
        }

        hourlyCount++;
        dailyCount++;
        lastEmailSent = now;
    }

    /**
     * Check if hourly limit exceeded
     */
    public boolean isHourlyLimitExceeded(int maxHourly) {
        if (hourlyResetTime == null || 
            hourlyResetTime.isBefore(LocalDateTime.now().minusHours(1))) {
            return false; // Period reset, not exceeded
        }
        return hourlyCount >= maxHourly;
    }

    /**
     * Check if daily limit exceeded
     */
    public boolean isDailyLimitExceeded(int maxDaily) {
        if (dailyResetDate == null || 
            !dailyResetDate.equals(LocalDate.now())) {
            return false; // Period reset, not exceeded
        }
        return dailyCount >= maxDaily;
    }
}


