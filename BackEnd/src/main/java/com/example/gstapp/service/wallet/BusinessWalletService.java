package com.example.gstapp.service.wallet;

import com.example.gstapp.model.wallet.BusinessWalletHistory;
import com.example.gstapp.model.wallet.BussinessWallet;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.wallet.BusinessWalletHistoryRepository;
import com.example.gstapp.repository.wallet.BusinessWalletRepository;
import com.example.gstapp.repository.invoice.InvoiceRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class BusinessWalletService {

    private final BusinessWalletRepository businessWalletRepository;
    private final InvoiceRepository invoiceRepository;
    private final UserRepository userRepository;
    private final BusinessWalletHistoryRepository businessWalletHistoryRepository;
    private final AutoPayService autoPayService;

    /**
     * Calculate total amount from all invoices (sales) for a user
     * This sums up the totalAmount from invoices table
     */
    @Transactional(readOnly = true)
    public BigDecimal calculateTotalAmountFromInvoices(Long userId) {
        BigDecimal totalAmount = invoiceRepository.sumTotalAmountByUserId(userId);
        return totalAmount != null ? totalAmount : BigDecimal.ZERO;
    }

    /**
     * Get or create BusinessWallet for a user
     * Updates the amount field with total from invoices minus loan payments
     * This ensures the amount reflects net sales after loan payments
     * Handles duplicate wallets by merging them into a single wallet
     */
    @Transactional
    public BussinessWallet getOrCreateBusinessWallet(Long userId) {
        // First try to get a single wallet
        Optional<BussinessWallet> walletOpt;
        try {
            walletOpt = businessWalletRepository.findByUserId(userId);
        } catch (org.springframework.dao.IncorrectResultSizeDataAccessException e) {
            // Handle duplicate wallets - merge them
            return handleDuplicateWallets(userId);
        }
        
        BussinessWallet wallet;
        if (walletOpt.isPresent()) {
            wallet = walletOpt.get();
        } else {
            // Check if there are multiple wallets (duplicates)
            List<BussinessWallet> wallets = businessWalletRepository.findAllByUserId(userId);
            if (!wallets.isEmpty()) {
                return handleDuplicateWallets(userId);
            }
            
            // Create new wallet if none exists
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));
            wallet = new BussinessWallet();
            wallet.setUser(user);
            wallet.setCurrentBalance(BigDecimal.ZERO);
            wallet.setAmount(BigDecimal.ZERO);
            wallet.setLoanPaidAmount(BigDecimal.ZERO);
        }
        
        // Calculate total from invoices
        BigDecimal totalFromInvoices = calculateTotalAmountFromInvoices(userId);
        
        // Calculate net amount: total from invoices - loan payments
        // This ensures loan payments are deducted from total sales
        BigDecimal loanPaid = wallet.getLoanPaidAmount();
        BigDecimal netAmount = totalFromInvoices.subtract(loanPaid);
        if (netAmount.compareTo(BigDecimal.ZERO) < 0) {
            netAmount = BigDecimal.ZERO;
        }
        wallet.setAmount(netAmount);
        
        return businessWalletRepository.save(wallet);
    }
    
    /**
     * Handle duplicate wallets by merging them into one
     * Keeps the most recent wallet and merges balances from others
     * Note: This method is public to allow @Transactional to work (Spring AOP limitation)
     */
    @Transactional
    public BussinessWallet handleDuplicateWallets(Long userId) {
        List<BussinessWallet> wallets = businessWalletRepository.findAllByUserId(userId);
        
        if (wallets.isEmpty()) {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));
            BussinessWallet wallet = new BussinessWallet();
            wallet.setUser(user);
            wallet.setCurrentBalance(BigDecimal.ZERO);
            wallet.setAmount(BigDecimal.ZERO);
            wallet.setLoanPaidAmount(BigDecimal.ZERO);
            return businessWalletRepository.save(wallet);
        }
        
        if (wallets.size() == 1) {
            return wallets.get(0);
        }
        
        // Sort by updatedAt descending to get the most recent one
        wallets.sort((w1, w2) -> {
            if (w1.getUpdatedAt() == null && w2.getUpdatedAt() == null) return 0;
            if (w1.getUpdatedAt() == null) return 1;
            if (w2.getUpdatedAt() == null) return -1;
            return w2.getUpdatedAt().compareTo(w1.getUpdatedAt());
        });
        
        // Use the most recent wallet as the primary one
        BussinessWallet primaryWallet = wallets.get(0);
        
        // Merge balances from all other wallets
        BigDecimal totalCurrentBalance = primaryWallet.getCurrentBalance();
        BigDecimal totalLoanPaidAmount = primaryWallet.getLoanPaidAmount();
        
        for (int i = 1; i < wallets.size(); i++) {
            BussinessWallet duplicate = wallets.get(i);
            totalCurrentBalance = totalCurrentBalance.add(duplicate.getCurrentBalance());
            totalLoanPaidAmount = totalLoanPaidAmount.add(duplicate.getLoanPaidAmount());
        }
        
        // Update primary wallet with merged values
        primaryWallet.setCurrentBalance(totalCurrentBalance);
        primaryWallet.setLoanPaidAmount(totalLoanPaidAmount);
        
        // Delete duplicate wallets
        for (int i = 1; i < wallets.size(); i++) {
            businessWalletRepository.delete(wallets.get(i));
        }
        
        // Calculate total from invoices
        BigDecimal totalFromInvoices = calculateTotalAmountFromInvoices(userId);
        
        // Calculate net amount: total from invoices - loan payments
        BigDecimal netAmount = totalFromInvoices.subtract(totalLoanPaidAmount);
        if (netAmount.compareTo(BigDecimal.ZERO) < 0) {
            netAmount = BigDecimal.ZERO;
        }
        primaryWallet.setAmount(netAmount);
        
        return businessWalletRepository.save(primaryWallet);
    }

    /**
     * Set loan balance (for initial setup or manual adjustment)
     * This SETS the balance, it doesn't deduct
     */
    @Transactional
    public BussinessWallet setLoanBalance(Long userId, BigDecimal selectedAmount) {
        BussinessWallet wallet = getOrCreateBusinessWallet(userId);

        wallet.setCurrentBalance(Objects.requireNonNullElse(selectedAmount, BigDecimal.ZERO));
        
        BussinessWallet saved = businessWalletRepository.save(wallet);
        
        // Check and execute autopay after balance update
        try {
            autoPayService.checkAndExecuteAutoPay(userId);
        } catch (Exception e) {
            log.error("Error checking autopay after setLoanBalance for user {}: {}", userId, e.getMessage(), e);
        }
        
        return saved;
    }
    
    /**
     * Save wallet (helper method for external use)
     * Note: This method will trigger autopay check if balance changed
     */
    @Transactional
    public BussinessWallet saveWallet(BussinessWallet wallet) {
        BussinessWallet saved = businessWalletRepository.save(wallet);
        
        // Check and execute autopay after balance update
        if (wallet.getUser() != null) {
            try {
                autoPayService.checkAndExecuteAutoPay(wallet.getUser().getId());
            } catch (Exception e) {
                log.error("Error checking autopay after saveWallet for user {}: {}",
                    wallet.getUser().getId(), e.getMessage(), e);
            }
        }
        
        return saved;
    }

    /**
     * Get BusinessWallet for a user
     * Returns wallet with updated amount from invoices
     */
    @Transactional
    public BussinessWallet getBusinessWallet(Long userId) {
        return getOrCreateBusinessWallet(userId);
    }

    /**
     * Pay loan amount directly
     * Deducts the loan payment from current balance, updates loanPaidAmount, and deducts from total sales (amount)
     */
    @Transactional
    public BussinessWallet payLoanAmount(Long userId, BigDecimal loanAmount) {
        BussinessWallet wallet = getOrCreateBusinessWallet(userId);
        
        if (loanAmount == null || loanAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Loan amount must be greater than zero");
        }
        
        BigDecimal currentLoan = wallet.getCurrentBalance();
        BigDecimal currentTotalSales = wallet.getAmount();
        
        // Check if loan is already nil (0)
        if (currentLoan.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Loan Nil - Cannot deduct. Loan balance is already 0.");
        }
        
        // Check if sufficient loan balance
        if (currentLoan.compareTo(loanAmount) < 0) {
            // Only deduct available loan balance
            BigDecimal availableLoan = currentLoan;
            wallet.setCurrentBalance(BigDecimal.ZERO);
            wallet.setLoanPaidAmount(wallet.getLoanPaidAmount().add(availableLoan));
            
            // Recalculate amount (total from invoices - loan payments)
            // This ensures the deduction is reflected in total sales
            BigDecimal totalFromInvoices = calculateTotalAmountFromInvoices(userId);
            BigDecimal newTotalSales = totalFromInvoices.subtract(wallet.getLoanPaidAmount());
            if (newTotalSales.compareTo(BigDecimal.ZERO) < 0) {
                newTotalSales = BigDecimal.ZERO;
            }
            wallet.setAmount(newTotalSales);
            
            // Create history entry for partial payment
            User user = wallet.getUser();
            BusinessWalletHistory history = new BusinessWalletHistory();
            history.setUser(user);
            history.setInvoiceNumber(null);
            history.setCommissionAmount(BigDecimal.ZERO);
            history.setTotalAmountOfSale(availableLoan);
            history.setTransactionType("LOAN_PAYMENT");
            businessWalletHistoryRepository.save(history);
            
            log.info("Partial loan payment processed for user {}: payment={}, previousTotalSales={}, newTotalSales={}",
                userId, availableLoan, currentTotalSales, newTotalSales);
            
            throw new IllegalArgumentException("Loan Nil - Only " + availableLoan + " was deducted. Loan balance is now 0.");
        }
        
        // Deduct from current balance
        BigDecimal newLoanBalance = currentLoan.subtract(loanAmount);
        wallet.setCurrentBalance(newLoanBalance);
        
        // Add to loan paid amount
        wallet.setLoanPaidAmount(wallet.getLoanPaidAmount().add(loanAmount));
        
        // Recalculate amount (total from invoices - loan payments)
        // This ensures the deduction is reflected in total sales and main board
        BigDecimal totalFromInvoices = calculateTotalAmountFromInvoices(userId);
        BigDecimal newTotalSales = totalFromInvoices.subtract(wallet.getLoanPaidAmount());
        if (newTotalSales.compareTo(BigDecimal.ZERO) < 0) {
            newTotalSales = BigDecimal.ZERO;
        }
        wallet.setAmount(newTotalSales);
        
        // Create history entry
        User user = wallet.getUser();
        BusinessWalletHistory history = new BusinessWalletHistory();
        history.setUser(user);
        history.setInvoiceNumber(null);
        history.setCommissionAmount(BigDecimal.ZERO);
        history.setTotalAmountOfSale(loanAmount);
        history.setTransactionType("LOAN_PAYMENT");
        businessWalletHistoryRepository.save(history);
        
        log.info("Loan payment processed for user {}: payment={}, previousLoanBalance={}, newLoanBalance={}, previousTotalSales={}, newTotalSales={}",
            userId, loanAmount, currentLoan, newLoanBalance, currentTotalSales, newTotalSales);
        
        // Check if loan became nil after deduction
        if (newLoanBalance.compareTo(BigDecimal.ZERO) == 0) {
            log.info("Loan balance is now 0 after payment for user {}", userId);
        }
        
        BussinessWallet saved = businessWalletRepository.save(wallet);
        
        // Check and execute autopay after balance update
        try {
            autoPayService.checkAndExecuteAutoPay(userId);
        } catch (Exception e) {
            log.error("Error checking autopay after payLoanAmount for user {}: {}", userId, e.getMessage(), e);
        }
        
        return saved;
    }

    /**
     * @deprecated Use CommissionService.calculateCommission() instead
     * This method is kept for backward compatibility but delegates to CommissionService
     */
    @Deprecated
    public BigDecimal calculateCommission(BigDecimal totalAmountOfSale) {
        // Delegate to CommissionService - this will be removed in future version
        // Note: This requires CommissionService to be injected, but we'll keep it simple for now
        if (totalAmountOfSale == null || totalAmountOfSale.compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO;
        }
        // Fallback calculation if CommissionService is not available
        // Using 0.5% (0.005 as decimal) to match current commission rate
        return totalAmountOfSale.multiply(new BigDecimal("0.005"))
                .setScale(2, RoundingMode.HALF_UP);
    }

    /**
     * @deprecated Use CommissionService.recordCommissionHistory() instead
     * This method is kept for backward compatibility
     */
    @Deprecated
    @Transactional
    public void recordCommissionHistory(Long userId, String invoiceNumber, BigDecimal totalAmountOfSale, boolean addToBalance) {
        // This method is deprecated - use CommissionService instead
        // Keeping for backward compatibility only
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));
        
        BigDecimal commissionAmount = calculateCommission(totalAmountOfSale);
        
        BusinessWalletHistory history = new BusinessWalletHistory();
        history.setUser(user);
        history.setInvoiceNumber(invoiceNumber);
        history.setCommissionAmount(commissionAmount);
        history.setTotalAmountOfSale(totalAmountOfSale);
        history.setTransactionType("COMMISSION");
        
        businessWalletHistoryRepository.save(history);
        
        if (addToBalance) {
            BussinessWallet wallet = getOrCreateBusinessWallet(userId);
            wallet.setCurrentBalance(wallet.getCurrentBalance().add(commissionAmount));
            businessWalletRepository.save(wallet);
        }
    }
    
    /**
     * @deprecated Use CommissionService.recordCommissionHistory() instead
     */
    @Deprecated
    @Transactional
    public void recordCommissionHistory(Long userId, String invoiceNumber, BigDecimal totalAmountOfSale) {
        recordCommissionHistory(userId, invoiceNumber, totalAmountOfSale, false);
    }

    /**
     * Record invoice deduction history when an invoice is created
     * Records the commission rate deduction from loan balance (currently 0.5%)
     */
    @Transactional
    public void recordInvoiceDeductionHistory(Long userId, String invoiceNumber, BigDecimal deductionAmount, BigDecimal invoiceGrandTotal) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));
        
        BusinessWalletHistory history = new BusinessWalletHistory();
        history.setUser(user);
        history.setInvoiceNumber(invoiceNumber);
        history.setCommissionAmount(deductionAmount); // Store the deduction amount in commissionAmount field
        history.setTotalAmountOfSale(invoiceGrandTotal); // Store the invoice grand total
        history.setTransactionType("INVOICE_DEDUCTION"); // New transaction type for invoice deductions
        businessWalletHistoryRepository.save(history);
    }

    /**
     * Get wallet history for a user
     */
    @Transactional(readOnly = true)
    public List<BusinessWalletHistory> getWalletHistory(Long userId) {
        return businessWalletHistoryRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }
}

