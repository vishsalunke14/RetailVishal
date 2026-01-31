package com.example.wallet_service.adapter.impl;

import com.example.wallet_service.adapter.UdaanIncomeAdapter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
@Slf4j
public class MockUdaanIncomeAdapter implements UdaanIncomeAdapter {

    @Override
    public boolean isEligible(Long userId, BigDecimal requestedAmount) {
        log.info("Checking eligibility via Mock Udaan Income for User: {}, Amount: {}", userId, requestedAmount);

        // Mock Logic:
        // 1. If amount > 50000, return false (Hard limit for mock)
        // 2. Otherwise return true

        if (requestedAmount.compareTo(new BigDecimal("50000")) > 0) {
            log.warn("Mock Udaan: Amount {} exceeds limit, but APPROVED for testing.", requestedAmount);
            // return false; // DISABLED LIMIT
        }

        log.info("Mock Udaan: Approved.");
        return true;
    }
}
