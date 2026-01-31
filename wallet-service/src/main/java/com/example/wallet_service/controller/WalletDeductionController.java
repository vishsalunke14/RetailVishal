package com.example.wallet_service.controller;

import com.example.wallet_service.dto.CommissionDeductionRequest;
import com.example.wallet_service.dto.CommissionDeductionResponse;
import com.example.wallet_service.dto.LoanEmiDeductionRequest;
import com.example.wallet_service.service.WalletService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@RestController
@RequestMapping("/wallet")
@RequiredArgsConstructor
@Slf4j
public class WalletDeductionController {

    private final WalletService walletService;

    /**
     * Deduct commission when invoice is created
     */
    @PostMapping("/deduct/invoice-commission")
    public ResponseEntity<CommissionDeductionResponse> deductInvoiceCommission(
            @RequestBody CommissionDeductionRequest request) {

        log.info("Received invoice commission deduction request: {}", request);

        CommissionDeductionResponse response = walletService.deductInvoiceCommission(request);

        if (response.isSuccess()) {
            return ResponseEntity.ok(response);
        } else {
            return ResponseEntity.badRequest().body(response);
        }
    }

    /**
     * Deduct EMI for loan installment
     */
    @PostMapping("/deduct/loan-emi")
    public ResponseEntity<CommissionDeductionResponse> deductLoanEmi(
            @RequestBody LoanEmiDeductionRequest request) {

        log.info("Received loan EMI deduction request: {}", request);

        CommissionDeductionResponse response = walletService.deductLoanEmi(request);

        if (response.isSuccess()) {
            return ResponseEntity.ok(response);
        } else {
            return ResponseEntity.badRequest().body(response);
        }
    }

    /**
     * Get wallet balance for the authenticated user
     */
        @GetMapping("/balance")
        public ResponseEntity<BigDecimal> getBalance(java.security.Principal principal) {
            Long userId = Long.parseLong(principal.getName());
            log.info("Fetching wallet balance for user: {}", userId);
            BigDecimal balance = walletService.getBalance(userId);
            return ResponseEntity.ok(balance);
        }
    }