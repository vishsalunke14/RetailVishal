package com.example.gstapp.controller.wallet;

import com.example.gstapp.dto.wallet.*;
import com.example.gstapp.model.wallet.AutoPay;
import com.example.gstapp.model.wallet.BussinessWallet;
import com.example.gstapp.model.wallet.BusinessWalletHistory;
import com.example.gstapp.service.wallet.AutoPayService;
import com.example.gstapp.service.wallet.BusinessWalletService;
import com.example.gstapp.service.authentication.SecurityService;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/business-wallet")
public class BusinessWalletController {

    private final BusinessWalletService businessWalletService;
    private final AutoPayService autoPayService;
    private final SecurityService securityService;

    /**
     * GET /api/v1/business-wallet
     * Get business wallet for the authenticated user
     * Returns wallet with currentBalance and amount (calculated from invoices)
     */
    @GetMapping
    public ResponseEntity<?> getBusinessWallet() {
        Long userId = securityService.getCurrentUserId();
        try {
            BussinessWallet wallet = businessWalletService.getBusinessWallet(userId);
            BusinessWalletDTO dto = toDTO(wallet);
            
            // Check if loan is nil and add message
            if (wallet.getCurrentBalance().compareTo(BigDecimal.ZERO) == 0) {
                return ResponseEntity.ok(new BusinessWalletResponse(dto, "Loan Nil - Balance is 0"));
            }
            
            return ResponseEntity.ok(dto);
        } catch (RuntimeException e) {
            log.error("Error getting business wallet for userId: {}", userId, e);
            return ResponseEntity.status(500).body("Error retrieving business wallet: " + e.getMessage());
        } catch (Exception e) {
            log.error("Unexpected error getting business wallet for userId: {}", userId, e);
            return ResponseEntity.status(500).body("Internal server error: " + e.getMessage());
        }
    }

    /**
     * PUT /api/v1/business-wallet/update-balance
     * Update current balance - sets the loan amount (for initial setup or manual adjustment)
     * Request body: { "selectedAmount": 1000.00 }
     * NOTE: This SETS the balance, it doesn't deduct. Use /pay-loan to deduct.
     */
    @PutMapping("/update-balance")
    public ResponseEntity<?> updateCurrentBalance(@RequestBody UpdateBalanceRequest request) {
        Long userId = securityService.getCurrentUserId();
        try {
            BussinessWallet wallet = businessWalletService.setLoanBalance(userId, request.getSelectedAmount());
            BusinessWalletDTO dto = toDTO(wallet);
            return ResponseEntity.ok(dto);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * GET /api/v1/business-wallet/amount
     * Get calculated amount from invoices (total of sales)
     */
    @GetMapping("/amount")
    public ResponseEntity<AmountResponse> getAmountFromInvoices() {
        Long userId = securityService.getCurrentUserId();
        BigDecimal amount = businessWalletService.calculateTotalAmountFromInvoices(userId);
        return ResponseEntity.ok(new AmountResponse(amount));
    }

    /**
     * POST /api/v1/business-wallet/pay-loan
     * Pay loan amount directly - deducts from current balance
     * Request body: { "loanAmount": 500.00 }
     */
    @PostMapping("/pay-loan")
    public ResponseEntity<?> payLoanAmount(@RequestBody(required = false) PayLoanRequest request) {
        Long userId = securityService.getCurrentUserId();
        try {
            log.info("Pay loan request received for userId: {}, request: {}", userId, request);
            
            if (request == null) {
                log.error("Request body is null");
                return ResponseEntity.badRequest().body("Request body is required with loanAmount field");
            }
            
            if (request.getLoanAmount() == null) {
                log.error("loanAmount is null in request");
                return ResponseEntity.badRequest().body("loanAmount field is required and cannot be null");
            }
            
            log.info("Processing loan payment: userId={}, loanAmount={}", userId, request.getLoanAmount());
            BussinessWallet wallet = businessWalletService.payLoanAmount(userId, request.getLoanAmount());
            BusinessWalletDTO dto = toDTO(wallet);
            log.info("Loan payment successful for userId: {}", userId);
            return ResponseEntity.ok(dto);
        } catch (IllegalArgumentException e) {
            log.error("IllegalArgumentException: {}", e.getMessage(), e);
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (RuntimeException e) {
            log.error("RuntimeException: {}", e.getMessage(), e);
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (Exception e) {
            log.error("Unexpected error: {}", e.getMessage(), e);
            return ResponseEntity.status(500).body("Internal server error: " + e.getMessage());
        }
    }

    /**
     * GET /api/v1/business-wallet/history
     * Get wallet transaction history
     */
    @GetMapping("/history")
    public ResponseEntity<List<BusinessWalletHistoryDTO>> getWalletHistory() {
        Long userId = securityService.getCurrentUserId();
        List<BusinessWalletHistory> history = businessWalletService.getWalletHistory(userId);
        List<BusinessWalletHistoryDTO> historyDTOs = history.stream()
                .map(this::historyToDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(historyDTOs);
    }

    // ========== AutoPay Endpoints ==========

    /**
     * POST /api/v1/business-wallet/autopay
     * Create or update AutoPay settings
     * Request body: { "topUpAmount": 1000.00, "triggerAmount": 500.00 }
     */
    @PostMapping("/autopay")
    public ResponseEntity<AutoPayDTO> createOrUpdateAutoPay(@RequestBody AutoPayRequest request) {
        Long userId = securityService.getCurrentUserId();
        try {
            AutoPay autoPay = autoPayService.createOrUpdateAutoPay(
                    userId, request.getTopUpAmount(), request.getTriggerAmount());
            AutoPayDTO dto = autoPayToDTO(autoPay);
            return ResponseEntity.ok(dto);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    /**
     * GET /api/v1/business-wallet/autopay
     * Get AutoPay settings for the authenticated user
     */
    @GetMapping("/autopay")
    public ResponseEntity<AutoPayDTO> getAutoPay() {
        Long userId = securityService.getCurrentUserId();
        Optional<AutoPay> autoPayOpt = autoPayService.getAutoPay(userId);
        if (autoPayOpt.isPresent()) {
            AutoPayDTO dto = autoPayToDTO(autoPayOpt.get());
            return ResponseEntity.ok(dto);
        } else {
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * DELETE /api/v1/business-wallet/autopay
     * Delete (deactivate) AutoPay for the authenticated user
     */
    @DeleteMapping("/autopay")
    public ResponseEntity<Void> deleteAutoPay() {
        Long userId = securityService.getCurrentUserId();
        try {
            autoPayService.deleteAutoPay(userId);
            return ResponseEntity.ok().build();
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // Helper method to convert entity to DTO
    private BusinessWalletDTO toDTO(BussinessWallet wallet) {
        BusinessWalletDTO dto = new BusinessWalletDTO();
        dto.setId(wallet.getId());
        dto.setUserId(wallet.getUser().getId());
        dto.setCurrentBalance(wallet.getCurrentBalance());
        dto.setAmount(wallet.getAmount());
        dto.setLoanPaidAmount(wallet.getLoanPaidAmount());
        dto.setCreatedAt(wallet.getCreatedAt());
        dto.setUpdatedAt(wallet.getUpdatedAt());
        return dto;
    }

    // Helper method to convert AutoPay entity to DTO
    private AutoPayDTO autoPayToDTO(AutoPay autoPay) {
        AutoPayDTO dto = new AutoPayDTO();
        dto.setId(autoPay.getId());
        dto.setUserId(autoPay.getUser().getId());
        dto.setTopUpAmount(autoPay.getTopUpAmount());
        dto.setTriggerAmount(autoPay.getTriggerAmount());
        dto.setIsActive(autoPay.getIsActive());
        dto.setCreatedAt(autoPay.getCreatedAt());
        dto.setUpdatedAt(autoPay.getUpdatedAt());
        return dto;
    }

    // Helper method to convert BusinessWalletHistory entity to DTO
    private BusinessWalletHistoryDTO historyToDTO(BusinessWalletHistory history) {
        BusinessWalletHistoryDTO dto = new BusinessWalletHistoryDTO();
        dto.setId(history.getId());
        dto.setUserId(history.getUser().getId());
        dto.setInvoiceNumber(history.getInvoiceNumber());
        dto.setDate(history.getDate());
        dto.setTime(history.getTime());
        dto.setCommissionAmount(history.getCommissionAmount());
        dto.setTotalAmountOfSale(history.getTotalAmountOfSale());
        dto.setTransactionType(history.getTransactionType());
        dto.setCreatedAt(history.getCreatedAt());
        return dto;
    }

    // Inner class for update balance request
    @Setter
    @Getter
    public static class UpdateBalanceRequest {
        private BigDecimal selectedAmount;

    }

    // Inner class for amount response
    @Setter
    @Getter
    public static class AmountResponse {
        private BigDecimal amount;

        public AmountResponse(BigDecimal amount) {
            this.amount = amount;
        }

    }

    // Inner class for pay loan request
    @Setter
    @Getter
    public static class PayLoanRequest {
        private BigDecimal loanAmount;

    }

    // Inner class for AutoPay request
    @Setter
    @Getter
    public static class AutoPayRequest {
        private BigDecimal topUpAmount;
        private BigDecimal triggerAmount;

    }

    // Inner class for Business Wallet Response with message
    @Setter
    @Getter
    public static class BusinessWalletResponse {
        private BusinessWalletDTO wallet;
        private String message;

        public BusinessWalletResponse(BusinessWalletDTO wallet, String message) {
            this.wallet = wallet;
            this.message = message;
        }

    }
}

