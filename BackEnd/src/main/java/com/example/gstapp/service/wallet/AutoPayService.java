package com.example.gstapp.service.wallet;

import com.example.gstapp.model.wallet.AutoPay;
import com.example.gstapp.model.wallet.BussinessWallet;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.wallet.AutoPayRepository;
import com.example.gstapp.repository.wallet.BusinessWalletRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AutoPayService {

    private final AutoPayRepository autoPayRepository;
    private final UserRepository userRepository;
    private final BusinessWalletRepository businessWalletRepository;

    /**
     * Create or update AutoPay settings for a user
     */
    @Transactional
    public AutoPay createOrUpdateAutoPay(Long userId, BigDecimal topUpAmount, BigDecimal triggerAmount) {
        if (topUpAmount == null || topUpAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Top-up amount must be greater than zero");
        }
        if (triggerAmount == null || triggerAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Trigger amount must be greater than zero");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));

        Optional<AutoPay> existingAutoPay = autoPayRepository.findByUserId(userId);
        
        AutoPay autoPay;
        if (existingAutoPay.isPresent()) {
            autoPay = existingAutoPay.get();
            autoPay.setTopUpAmount(topUpAmount);
            autoPay.setTriggerAmount(triggerAmount);
            autoPay.setIsActive(true);
        } else {
            autoPay = new AutoPay(user, topUpAmount, triggerAmount);
        }

        return autoPayRepository.save(autoPay);
    }

    /**
     * Get AutoPay settings for a user
     */
    @Transactional(readOnly = true)
    public Optional<AutoPay> getAutoPay(Long userId) {
        return autoPayRepository.findByUserId(userId);
    }

    /**
     * Get active AutoPay settings for a user
     */
    @Transactional(readOnly = true)
    public Optional<AutoPay> getActiveAutoPay(Long userId) {
        return autoPayRepository.findByUserIdAndIsActiveTrue(userId);
    }

    /**
     * Delete (deactivate) AutoPay for a user
     */
    @Transactional
    public void deleteAutoPay(Long userId) {
        Optional<AutoPay> autoPayOpt = autoPayRepository.findByUserId(userId);
        if (autoPayOpt.isPresent()) {
            AutoPay autoPay = autoPayOpt.get();
            autoPay.setIsActive(false);
            autoPayRepository.save(autoPay);
        } else {
            throw new RuntimeException("AutoPay not found for user id: " + userId);
        }
    }

    /**
     * Check if auto-pay should be triggered and execute if needed
     * This should be called when balance is updated
     */
    @Transactional
    public void checkAndExecuteAutoPay(Long userId) {
        Optional<AutoPay> autoPayOpt = getActiveAutoPay(userId);
        if (autoPayOpt.isEmpty()) {
            return; // No active auto-pay configured
        }

        AutoPay autoPay = autoPayOpt.get();
        Optional<BussinessWallet> walletOpt = businessWalletRepository.findByUserId(userId);
        
        if (walletOpt.isEmpty()) {
            return; // No wallet found
        }

        BussinessWallet wallet = walletOpt.get();
        
        // Check if current balance is below trigger amount
        if (wallet.getCurrentBalance().compareTo(autoPay.getTriggerAmount()) < 0) {
            // Execute auto top-up
            wallet.setCurrentBalance(wallet.getCurrentBalance().add(autoPay.getTopUpAmount()));
            businessWalletRepository.save(wallet);
        }
    }
}

