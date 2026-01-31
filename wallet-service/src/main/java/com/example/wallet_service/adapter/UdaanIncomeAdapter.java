package com.example.wallet_service.adapter;

import java.math.BigDecimal;

public interface UdaanIncomeAdapter {
    /**
     * Checks if the user is eligible for the requested loan amount.
     * 
     * @param userId          The User ID
     * @param requestedAmount The amount requested
     * @return true if eligible, false otherwise
     */
    boolean isEligible(Long userId, BigDecimal requestedAmount);
}
