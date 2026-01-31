package com.example.gstapp.service.wallet;

import com.example.gstapp.model.wallet.BusinessWalletHistory;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.wallet.BusinessWalletHistoryRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Service for handling commission calculations and recording.
 * 
 * <p>Extracted from BusinessWalletService and InvoiceService to separate concerns.
 * Commission rate is configurable via application.properties.</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CommissionService {

    private final BusinessWalletHistoryRepository historyRepository;
    private final UserRepository userRepository;
    private final BusinessWalletService businessWalletService;

    /**
     * Commission rate as percentage (e.g., 0.5 for 0.5%).
     * Configurable via app.commission.rate property (default: 0.5).
     */
    @Value("${app.commission.rate:0.5}")
    private BigDecimal commissionRatePercent;


    /**
     * Calculates commission amount based on total sale amount.
     * 
     * @param totalAmountOfSale Total sale amount
     * @return Commission amount (0 if totalAmountOfSale is null or <= 0)
     */
    public BigDecimal calculateCommission(BigDecimal totalAmountOfSale) {
        if (totalAmountOfSale == null || totalAmountOfSale.compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO;
        }
        
        // Convert percentage to decimal (e.g., 0.5% = 0.005)
        BigDecimal rateDecimal = commissionRatePercent.divide(new BigDecimal("100"), 4, RoundingMode.HALF_UP);
        BigDecimal commission = totalAmountOfSale
                .multiply(rateDecimal)
                .setScale(2, RoundingMode.HALF_UP);
        
        log.debug("Calculated commission: {}% of {} = {}", commissionRatePercent, totalAmountOfSale, commission);
        return commission;
    }

    /**
     * Records commission history when an invoice is created/updated.
     * 
     * @param userId User ID
     * @param invoiceNumber Invoice number
     * @param totalAmountOfSale Total sale amount
     * @param addToBalance If true, adds commission to wallet balance; if false, only records history
     */
    @Transactional
    public void recordCommissionHistory(Long userId, String invoiceNumber, BigDecimal totalAmountOfSale, boolean addToBalance) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));
        
        BigDecimal commissionAmount = calculateCommission(totalAmountOfSale);
        
        BusinessWalletHistory history = new BusinessWalletHistory();
        history.setUser(user);
        history.setInvoiceNumber(invoiceNumber);
        history.setCommissionAmount(commissionAmount);
        history.setTotalAmountOfSale(totalAmountOfSale);
        history.setTransactionType("COMMISSION");
        
        historyRepository.save(history);
        log.info("Commission history recorded: Invoice {}, Amount: {}, Commission: {}", 
                invoiceNumber, totalAmountOfSale, commissionAmount);
        
        // Update wallet balance with commission only if requested
        if (addToBalance) {
            var wallet = businessWalletService.getOrCreateBusinessWallet(userId);
            wallet.setCurrentBalance(wallet.getCurrentBalance().add(commissionAmount));
            businessWalletService.saveWallet(wallet);
            log.info("Commission added to wallet balance: {}", commissionAmount);
        }
    }
    
    /**
     * Records commission history without adding to balance (for backward compatibility).
     */
    @Transactional
    public void recordCommissionHistory(Long userId, String invoiceNumber, BigDecimal totalAmountOfSale) {
        recordCommissionHistory(userId, invoiceNumber, totalAmountOfSale, false);
    }

    /**
     * Gets the current commission rate percentage.
     */
    public BigDecimal getCommissionRatePercent() {
        return commissionRatePercent;
    }
}

