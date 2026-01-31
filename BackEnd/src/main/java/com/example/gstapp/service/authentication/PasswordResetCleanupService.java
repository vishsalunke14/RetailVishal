package com.example.gstapp.service.authentication;

import com.example.gstapp.repository.authentication.PasswordResetTokenRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class PasswordResetCleanupService {

    private final PasswordResetTokenRepository tokenRepository;

    // Run every hour to delete expired tokens
    // Cron: second minute hour day-of-month month day-of-week
    @Scheduled(cron = "0 0 * * * *")
    public void deleteExpiredTokensHourly() {
        LocalDateTime now = LocalDateTime.now();
        long removed = tokenRepository.deleteByExpiryDateBefore(now);
        if (removed > 0) {
            log.info("PasswordResetCleanupService: deleted {} expired password reset tokens.", removed);
        }
    }
}
