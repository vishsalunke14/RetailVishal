package com.example.gstapp.controller.wallet;

import com.example.gstapp.dto.wallet.*;
import com.example.gstapp.model.wallet.CreditRequest;
import com.example.gstapp.model.wallet.CreditWallet;
import com.example.gstapp.service.wallet.CreditRequestService;
import com.example.gstapp.service.authentication.SecurityService;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/credit-requests")
public class CreditRequestController {

    private final CreditRequestService creditRequestService;
    private final SecurityService securityService;

    /**
     * POST /api/v1/credit-requests
     * Create a new loan request for the authenticated user
     * Request body: { "requestedAmount": 10000.00 }
     */
    @PostMapping
    public ResponseEntity<?> createLoanRequest(@RequestBody CreateLoanRequestRequest request) {
        Long userId = securityService.getCurrentUserId();
        log.info("POST /api/v1/credit-requests - Creating loan request for user: {}", userId);
        try {
            if (request == null || request.getRequestedAmount() == null) {
                return ResponseEntity.badRequest().body("Request body is required with requestedAmount field");
            }
            
            CreditRequest creditRequest = creditRequestService.createLoanRequest(
                    userId, request.getRequestedAmount());
            CreditRequestDTO dto = toDTO(creditRequest);
            return ResponseEntity.ok(dto);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Internal server error: " + e.getMessage());
        }
    }

    /**
     * GET /api/v1/credit-requests
     * Get all loan requests for the authenticated user
     */
    @GetMapping
    public ResponseEntity<List<CreditRequestDTO>> getLoanRequests() {
        Long userId = securityService.getCurrentUserId();
        log.info("GET /api/v1/credit-requests - Fetching loan requests for user: {}", userId);
        List<CreditRequest> requests = creditRequestService.getLoanRequests(userId);
        List<CreditRequestDTO> dtos = requests.stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    /**
     * GET /api/v1/credit-requests/{id}
     * Get a specific loan request for the authenticated user
     */
    @GetMapping("/{id}")
    public ResponseEntity<CreditRequestDTO> getLoanRequest(@PathVariable Long id) {
        Long userId = securityService.getCurrentUserId();
        log.info("GET /api/v1/credit-requests/{} - Fetching loan request for user: {}", id, userId);
        try {
            CreditRequest request = creditRequestService.getLoanRequest(id, userId);
            CreditRequestDTO dto = toDTO(request);
            return ResponseEntity.ok(dto);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * GET /api/v1/credit-requests/status?status={status}
     * Get loan requests by status (PENDING, ACCEPTED, REJECTED) for the authenticated user
     */
    @GetMapping("/status")
    public ResponseEntity<List<CreditRequestDTO>> getLoanRequestsByStatus(@RequestParam String status) {
        Long userId = securityService.getCurrentUserId();
        log.info("GET /api/v1/credit-requests/status - Fetching {} requests for user: {}", status, userId);
        List<CreditRequest> requests = creditRequestService.getLoanRequestsByStatus(userId, status);
        List<CreditRequestDTO> dtos = requests.stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }

    /**
     * PUT /api/v1/credit-requests/{id}/accept
     * Accept a loan request (requires authorization)
     * Request body: { "remarks": "Approved" } (optional)
     */
    @PutMapping("/{id}/accept")
    public ResponseEntity<CreditRequestDTO> acceptLoanRequest(
            @PathVariable Long id,
            @RequestBody(required = false) AcceptRequestRequest request) {
        Long userId = securityService.getCurrentUserId();
        log.info("PUT /api/v1/credit-requests/{}/accept - Accepting loan request for user: {}", id, userId);
        securityService.verifyUserAccess(userId); // Authorization check
        try {
            String remarks = request != null ? request.getRemarks() : null;
            CreditRequest creditRequest = creditRequestService.acceptLoanRequest(id, userId, remarks);
            CreditRequestDTO dto = toDTO(creditRequest);
            return ResponseEntity.ok(dto);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(null);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * PUT /api/v1/credit-requests/{id}/reject
     * Reject a loan request (requires authorization)
     * Request body: { "remarks": "Not approved" } (optional)
     */
    @PutMapping("/{id}/reject")
    public ResponseEntity<CreditRequestDTO> rejectLoanRequest(
            @PathVariable Long id,
            @RequestBody(required = false) RejectRequestRequest request) {
        Long userId = securityService.getCurrentUserId();
        log.info("PUT /api/v1/credit-requests/{}/reject - Rejecting loan request for user: {}", id, userId);
        securityService.verifyUserAccess(userId); // Authorization check
        try {
            String remarks = request != null ? request.getRemarks() : null;
            CreditRequest creditRequest = creditRequestService.rejectLoanRequest(id, userId, remarks);
            CreditRequestDTO dto = toDTO(creditRequest);
            return ResponseEntity.ok(dto);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(null);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // ========== Credit Wallet Endpoints ==========

    /**
     * GET /api/v1/credit-requests/wallet
     * Get credit wallet for the authenticated user
     * Returns a default wallet DTO with zero balance if wallet doesn't exist (read-only operation)
     */
    @GetMapping("/wallet")
    public ResponseEntity<CreditWalletDTO> getCreditWallet() {
        Long userId = securityService.getCurrentUserId();
        log.info("GET /api/v1/credit-requests/wallet - Fetching credit wallet for user: {}", userId);
        try {
        CreditWallet wallet = creditRequestService.getCreditWallet(userId);
        CreditWalletDTO dto = toWalletDTO(wallet);
        return ResponseEntity.ok(dto);
        } catch (RuntimeException e) {
            if (e.getMessage() != null && e.getMessage().contains("not found")) {
                log.info("Credit wallet not found for user: {}, returning default wallet DTO", userId);
                // Return a default wallet DTO without creating it in the database (read-only)
                CreditWalletDTO defaultDto = new CreditWalletDTO();
                defaultDto.setUserId(userId);
                defaultDto.setCurrentBalance(BigDecimal.ZERO);
                return ResponseEntity.ok(defaultDto);
            }
            throw e;
        }
    }

    // Helper methods
    private CreditRequestDTO toDTO(CreditRequest request) {
        CreditRequestDTO dto = new CreditRequestDTO();
        dto.setId(request.getId());
        dto.setRequestNumber(request.getRequestNumber());
        dto.setUserId(request.getUser().getId());
        dto.setRequestedAmount(request.getRequestedAmount());
        dto.setCurrentLoanAmount(request.getCurrentLoanAmount());
        dto.setStatus(request.getStatus() != null ? request.getStatus().getCode() : null);
        dto.setIsAccepted(request.getIsAccepted());
        dto.setRemarks(request.getRemarks());
        dto.setCreatedAt(request.getCreatedAt());
        dto.setUpdatedAt(request.getUpdatedAt());
        return dto;
    }

    private CreditWalletDTO toWalletDTO(CreditWallet wallet) {
        CreditWalletDTO dto = new CreditWalletDTO();
        dto.setId(wallet.getId());
        dto.setUserId(wallet.getUser().getId());
        dto.setCurrentBalance(wallet.getCurrentBalance());
        dto.setCreatedAt(wallet.getCreatedAt());
        dto.setUpdatedAt(wallet.getUpdatedAt());
        return dto;
    }

    // Inner classes for request bodies
    @Setter
    @Getter
    public static class CreateLoanRequestRequest {
        private BigDecimal requestedAmount;

    }

    @Setter
    @Getter
    public static class AcceptRequestRequest {
        private String remarks;

    }

    @Setter
    @Getter
    public static class RejectRequestRequest {
        private String remarks;

    }
}

