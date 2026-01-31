package com.example.gstapp.service.authentication;

import com.example.gstapp.model.authentication.EmailRateLimit;
import com.example.gstapp.repository.authentication.EmailRateLimitRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Service to manage email rate limiting
 * Prevents abuse and spam by limiting emails per hour/day
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class EmailRateLimitService {

    private final EmailRateLimitRepository rateLimitRepository;

    @Value("${app.email.rate-limit.hourly:10}")
    private int maxHourlyEmails;

    @Value("${app.email.rate-limit.daily:50}")
    private int maxDailyEmails;

    /**
     * Check if email can be sent (rate limit not exceeded)
     * @param email Email address to check
     * @return true if email can be sent, false if rate limit exceeded
     */
    @Transactional(readOnly = true)
    public boolean canSendEmail(String email) {
        EmailRateLimit limit = rateLimitRepository.findByEmail(email)
            .orElseGet(() -> new EmailRateLimit(email));

        if (limit.isHourlyLimitExceeded(maxHourlyEmails)) {
            log.warn("Hourly rate limit exceeded for email: {}", email);
            return false;
        }

        if (limit.isDailyLimitExceeded(maxDailyEmails)) {
            log.warn("Daily rate limit exceeded for email: {}", email);
            return false;
        }

        return true;
    }

    /**
     * Record that an email was sent (increment counters)
     * @param email Email address
     */
    @Transactional
    public void recordEmailSent(String email) {
        EmailRateLimit limit = rateLimitRepository.findByEmail(email)
            .orElseGet(() -> new EmailRateLimit(email));

        limit.increment();
        rateLimitRepository.save(limit);
        log.debug("Recorded email sent for: {}, hourly: {}, daily: {}", 
            email, limit.getHourlyCount(), limit.getDailyCount());
    }

    /**
     * Get remaining emails allowed for the hour
     */
    @Transactional(readOnly = true)
    public int getRemainingHourlyEmails(String email) {
        EmailRateLimit limit = rateLimitRepository.findByEmail(email)
            .orElseGet(() -> new EmailRateLimit(email));

        if (limit.getHourlyResetTime() == null || 
            limit.getHourlyResetTime().isBefore(java.time.LocalDateTime.now().minusHours(1))) {
            return maxHourlyEmails; // Period reset
        }

        return Math.max(0, maxHourlyEmails - limit.getHourlyCount());
    }

    /**
     * Get remaining emails allowed for the day
     */
    @Transactional(readOnly = true)
    public int getRemainingDailyEmails(String email) {
        EmailRateLimit limit = rateLimitRepository.findByEmail(email)
            .orElseGet(() -> new EmailRateLimit(email));

        if (limit.getDailyResetDate() == null || 
            !limit.getDailyResetDate().equals(java.time.LocalDate.now())) {
            return maxDailyEmails; // Period reset
        }

        return Math.max(0, maxDailyEmails - limit.getDailyCount());
    }
}


