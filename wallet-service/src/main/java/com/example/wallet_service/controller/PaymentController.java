package com.example.wallet_service.controller;

import com.example.wallet_service.dto.PaymentInitRequest;
import com.example.wallet_service.dto.PaymentInitResponse;
import com.example.wallet_service.service.PayUService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PayUService payUService;

    @PostMapping(
            value = "/initiate"
    )
    public ResponseEntity<PaymentInitResponse> initiate(
            @RequestBody PaymentInitRequest req) {

        // BASIC VALIDATION (important)
        if (req.getUserId() == null || req.getAmount() == null) {
            return ResponseEntity.badRequest().build();
        }

        PaymentInitResponse response = payUService.initiate(
                req.getUserId(),
                req.getAmount(),
                req.getEmail(),
                req.getFirstname()
        );

        return ResponseEntity.ok(response);
    }
}
