package com.example.wallet_service.controller;

import com.example.wallet_service.dto.PendingEmiCheckResponse;
import com.example.wallet_service.service.EmiCheckService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/emi")
@RequiredArgsConstructor
@Slf4j
public class EmiCheckController {

    private final EmiCheckService emiCheckService;

    /**
     * Check if user has pending EMI and auto-deduct if balance is sufficient
     * Called by retail service before allowing invoice generation
     */
    @GetMapping("/check/{userId}")
    public ResponseEntity<PendingEmiCheckResponse> checkPendingEmi(@PathVariable Long userId) {
        log.info("Checking pending EMI for user: {}", userId);

        PendingEmiCheckResponse response = emiCheckService.checkAndDeductPendingEmi(userId);

        if (response.isCanProceed()) {
            return ResponseEntity.ok(response);
        } else {
            // EMI is due but insufficient balance - return 402 Payment Required
            return ResponseEntity.status(402).body(response);
        }
    }
}