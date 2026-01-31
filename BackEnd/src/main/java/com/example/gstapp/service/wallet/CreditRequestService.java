package com.example.gstapp.service.wallet;

import com.example.gstapp.model.wallet.BussinessWallet;
import com.example.gstapp.model.wallet.CreditRequest;
import com.example.gstapp.model.wallet.CreditWallet;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.model.enums.CreditRequestStatus;
import com.example.gstapp.repository.wallet.BusinessWalletRepository;
import com.example.gstapp.repository.wallet.CreditRequestRepository;
import com.example.gstapp.repository.wallet.CreditWalletRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class CreditRequestService {

    private final CreditRequestRepository creditRequestRepository;
    private final CreditWalletRepository creditWalletRepository;
    private final BusinessWalletRepository businessWalletRepository;
    private final UserRepository userRepository;

    /**
     * Create a new loan request
     * Rules:
     * 1. User cannot request another loan until current loan balance (BusinessWallet) is 0
     * 2. Maximum loan amount per request: ₹200,000 (2 lakh)
     */
    @Transactional
    public CreditRequest createLoanRequest(Long userId, BigDecimal requestedAmount) {
        if (requestedAmount == null || requestedAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Requested amount must be greater than zero");
        }

        // Maximum loan limit: ₹200,000 (2 lakh)
        BigDecimal maxLoanLimit = new BigDecimal("200000");
        if (requestedAmount.compareTo(maxLoanLimit) > 0) {
            throw new IllegalArgumentException("Loan request cannot exceed ₹2,00,000 (2 lakh) at a time");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));

        // Get current loan amount from business wallet
        Optional<BussinessWallet> businessWalletOpt = businessWalletRepository.findByUserId(userId);
        BigDecimal currentLoanAmount = businessWalletOpt
                .map(BussinessWallet::getCurrentBalance)
                .orElse(BigDecimal.ZERO);

        // Check if user has existing loan balance (BusinessWallet currentBalance > 0)
        if (currentLoanAmount.compareTo(BigDecimal.ZERO) > 0) {
            throw new IllegalArgumentException(
                "Cannot request new loan. You have an existing loan balance of ₹" + 
                currentLoanAmount + ". Please pay off your current loan (Business Wallet balance) before requesting a new one."
            );
        }

        // Check if user has any pending loan requests
        List<CreditRequest> pendingRequests = creditRequestRepository.findByUserIdAndStatusOrderByCreatedAtDesc(
            userId, CreditRequestStatus.PENDING
        );
        if (!pendingRequests.isEmpty()) {
            throw new IllegalArgumentException(
                "You already have a pending loan request. Please wait for it to be processed before requesting a new loan."
            );
        }

        CreditRequest request = new CreditRequest();
        request.setUser(user);
        request.setRequestedAmount(requestedAmount);
        request.setCurrentLoanAmount(currentLoanAmount);
        request.setStatus(CreditRequestStatus.PENDING);
        request.setIsAccepted(false);

        return creditRequestRepository.save(request);
    }

    /**
     * Accept a loan request
     * When accepted, adds the requested amount to both CreditWallet and BusinessWallet
     */
    @Transactional
    public CreditRequest acceptLoanRequest(Long requestId, Long userId, String remarks) {
        CreditRequest request = creditRequestRepository.findByIdAndUserId(requestId, userId)
                .orElseThrow(() -> new RuntimeException("Credit request not found"));

        if (request.getIsAccepted()) {
            throw new IllegalArgumentException("Request is already accepted");
        }

        if (request.getStatus() != CreditRequestStatus.PENDING) {
            throw new IllegalArgumentException("Only pending requests can be accepted");
        }

        // Accept the request
        request.setStatus(CreditRequestStatus.ACCEPTED);
        request.setIsAccepted(true);
        request.setRemarks(remarks);

        // Get or create credit wallet
        CreditWallet creditWallet = getOrCreateCreditWallet(userId);
        
        // Get or create business wallet
        Optional<BussinessWallet> businessWalletOpt = businessWalletRepository.findByUserId(userId);
        BussinessWallet businessWallet;
        if (businessWalletOpt.isPresent()) {
            businessWallet = businessWalletOpt.get();
        } else {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("User not found"));
            businessWallet = new BussinessWallet();
            businessWallet.setUser(user);
            businessWallet.setCurrentBalance(BigDecimal.ZERO);
            businessWallet.setAmount(BigDecimal.ZERO);
        }

        BigDecimal loanAmount = request.getRequestedAmount();

        // Add loan amount to CreditWallet currentBalance
        creditWallet.setCurrentBalance(creditWallet.getCurrentBalance().add(loanAmount));
        creditWalletRepository.save(creditWallet);

        // Add loan amount to BusinessWallet currentBalance
        businessWallet.setCurrentBalance(businessWallet.getCurrentBalance().add(loanAmount));
        businessWalletRepository.save(businessWallet);

        log.info("Loan request accepted: requestNumber={}, loanAmount={}, creditWalletBalance={}, businessWalletBalance={}", 
            request.getRequestNumber(), loanAmount, creditWallet.getCurrentBalance(), businessWallet.getCurrentBalance());

        return creditRequestRepository.save(request);
    }

    /**
     * Reject a loan request
     */
    @Transactional
    public CreditRequest rejectLoanRequest(Long requestId, Long userId, String remarks) {
        CreditRequest request = creditRequestRepository.findByIdAndUserId(requestId, userId)
                .orElseThrow(() -> new RuntimeException("Credit request not found"));

        if (request.getIsAccepted()) {
            throw new IllegalArgumentException("Cannot reject an already accepted request");
        }

        request.setStatus(CreditRequestStatus.REJECTED);
        request.setIsAccepted(false);
        request.setRemarks(remarks);

        return creditRequestRepository.save(request);
    }

    /**
     * Get all loan requests for a user
     */
    @Transactional(readOnly = true)
    public List<CreditRequest> getLoanRequests(Long userId) {
        return creditRequestRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    /**
     * Get loan requests by status
     */
    @Transactional(readOnly = true)
    public List<CreditRequest> getLoanRequestsByStatus(Long userId, CreditRequestStatus status) {
        return creditRequestRepository.findByUserIdAndStatusOrderByCreatedAtDesc(userId, status);
    }

    /**
     * Get loan requests by status (String overload for backward compatibility)
     */
    @Transactional(readOnly = true)
    public List<CreditRequest> getLoanRequestsByStatus(Long userId, String statusString) {
        CreditRequestStatus status = CreditRequestStatus.fromString(statusString, CreditRequestStatus.PENDING);
        return getLoanRequestsByStatus(userId, status);
    }

    /**
     * Get a specific loan request
     */
    @Transactional(readOnly = true)
    public CreditRequest getLoanRequest(Long requestId, Long userId) {
        return creditRequestRepository.findByIdAndUserId(requestId, userId)
                .orElseThrow(() -> new RuntimeException("Credit request not found"));
    }

    /**
     * Get or create CreditWallet for a user
     */
    @Transactional
    public CreditWallet getOrCreateCreditWallet(Long userId) {
        Optional<CreditWallet> walletOpt = creditWalletRepository.findByUserId(userId);
        
        if (walletOpt.isPresent()) {
            return walletOpt.get();
        } else {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));
            CreditWallet wallet = new CreditWallet();
            wallet.setUser(user);
            wallet.setCurrentBalance(BigDecimal.ZERO);
            return creditWalletRepository.save(wallet);
        }
    }

    /**
     * Get CreditWallet for a user (read-only - does not create if not exists)
     * This method only reads and throws exception if wallet doesn't exist.
     * Use getOrCreateCreditWallet() if you need to create the wallet.
     */
    @Transactional
    public CreditWallet getCreditWallet(Long userId) {
        return creditWalletRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Credit wallet not found for user: " + userId));
    }
}

