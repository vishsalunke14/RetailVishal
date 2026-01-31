package com.example.wallet_service.controller;

import com.example.wallet_service.dto.LoanRequest;
import com.example.wallet_service.dto.LoanResponse;
import com.example.wallet_service.service.CreditLoanService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/credit-loan")
@RequiredArgsConstructor
public class CreditLoanController {

    private final CreditLoanService creditLoanService;

    @PostMapping("/request")
    public ResponseEntity<LoanResponse> requestLoan(
            @Valid @RequestBody LoanRequest request,
            org.springframework.security.core.Authentication authentication) {

        Long userId = Long.parseLong((String) authentication.getPrincipal());
        return ResponseEntity.ok(creditLoanService.applyForLoan(userId, request));
    }

    @GetMapping("/wallet")
    public ResponseEntity<java.util.Map<String, Object>> getCreditWallet(
            org.springframework.security.core.Authentication authentication) {
        Long userId = Long.parseLong((String) authentication.getPrincipal());

        // Get user's loans
        java.util.List<LoanResponse> userLoans = creditLoanService.getLoansByUserId(userId);

        // Find active/approved loan
        LoanResponse activeLoan = userLoans.stream()
                .filter(loan -> "APPROVED".equals(loan.getStatus()) || "ACTIVE".equals(loan.getStatus()))
                .findFirst()
                .orElse(null);

        java.util.Map<String, Object> wallet = new java.util.HashMap<>();
        wallet.put("userId", userId);
        wallet.put("currentBalance", activeLoan != null ? activeLoan.getAmount() : java.math.BigDecimal.ZERO);
        wallet.put("activeLoan", activeLoan);
        wallet.put("loans", userLoans);
        wallet.put("hasActiveLoan", activeLoan != null);

        return ResponseEntity.ok(wallet);
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<LoanResponse>> getUserLoans(@PathVariable Long userId) {
        return ResponseEntity.ok(creditLoanService.getLoansByUserId(userId));
    }

    // Admin Endpoints

    @GetMapping("/admin/pending")
    public ResponseEntity<List<LoanResponse>> getPendingLoans() {
        // In a real app, strict security (@PreAuthorize("hasRole('ADMIN')")) would be
        // here.
        // Assuming gateway or filter handles basic auth checks or separation.
        return ResponseEntity.ok(creditLoanService.getPendingLoans());
    }

    @GetMapping("/admin/all")
    public ResponseEntity<List<LoanResponse>> getAllLoans() {
        return ResponseEntity.ok(creditLoanService.getAllLoans());
    }

    @GetMapping("/admin/{id}")
    public ResponseEntity<LoanResponse> getLoanById(@PathVariable Long id) {
        return creditLoanService.getLoanById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/admin/applications")
    public ResponseEntity<List<com.example.wallet_service.dto.AdminLoanTableResponse>> getAdminLoanTable() {
        return ResponseEntity.ok(creditLoanService.getAdminLoanTable());
    }

    @PostMapping("/admin/{id}/onhold")
    public ResponseEntity<LoanResponse> markLoanOnHold(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body) {
        String message = body != null ? body.getOrDefault("message", null) : null;
        return ResponseEntity.ok(creditLoanService.markLoanOnHold(id, message));
    }

    @PostMapping("/admin/{id}/approve")
    public ResponseEntity<LoanResponse> approveLoan(
            @PathVariable Long id,
            @RequestBody(required = false) com.example.wallet_service.dto.LoanApprovalRequest request) {
        return ResponseEntity.ok(creditLoanService.approveLoan(id, request));
    }

    @PostMapping("/admin/approve")
    public ResponseEntity<LoanResponse> approveLoanByUser(
            @RequestBody com.example.wallet_service.dto.LoanApprovalRequest request) {
        if (request.getUserId() == null) {
            throw new IllegalArgumentException("userId is required in the body");
        }
        return ResponseEntity.ok(creditLoanService.approveLoanByUserId(request));
    }

    @PostMapping("/admin/{id}/reject")
    public ResponseEntity<LoanResponse> rejectLoan(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String reason = body.getOrDefault("reason", "No reason provided");
        return ResponseEntity.ok(creditLoanService.rejectLoan(id, reason));
    }

    @PostMapping("/admin/reject")
    public ResponseEntity<LoanResponse> rejectUserLoan(
            @RequestBody @Valid com.example.wallet_service.dto.LoanRejectionRequest request) {
        return ResponseEntity.ok(creditLoanService.rejectLoanByUserId(request.getUserId(), request.getReason()));
    }

    @PatchMapping("/admin/{id}/transaction-id")
    public ResponseEntity<LoanResponse> updateTransactionId(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        String transactionId = body.get("transactionId");
        return ResponseEntity.ok(creditLoanService.updateTransactionId(id, transactionId));
    }
}
