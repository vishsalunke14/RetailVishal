package com.example.wallet_service.controller;

import com.example.wallet_service.Repository.WalletTransactionRepository;
import com.example.wallet_service.config.PayUConfig;
import com.example.wallet_service.model.WalletTransaction;
import com.example.wallet_service.service.WalletService;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.codec.digest.DigestUtils;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/payu")
@RequiredArgsConstructor
@Slf4j
public class PayUCallbackController {

    private final WalletService walletService;
    private final WalletTransactionRepository transactionRepo;
    private final PayUConfig config;
    private final ObjectMapper objectMapper;

    @PostMapping("/success")
    public ResponseEntity<String> success(@RequestParam Map<String, String> data) {

        try {
            // Clean the data
            Map<String, String> cleanData = new HashMap<>();
            data.forEach((key, value) -> {
                cleanData.put(key.trim(), value != null ? value.trim() : "");
            });

            // Extract all required fields
            String status = cleanData.getOrDefault("status", "");
            String txnId = cleanData.getOrDefault("txnid", "");
            String receivedHash = cleanData.getOrDefault("hash", "");
            String mihpayid = cleanData.getOrDefault("mihpayid", "");
            String mode = cleanData.getOrDefault("mode", "");
            String bankRefNum = cleanData.getOrDefault("bank_ref_num", "");
            String cardHash = cleanData.getOrDefault("cardHash", "");

            // Get all fields needed for hash
            String amount = cleanData.getOrDefault("amount", "");
            String productInfo = cleanData.getOrDefault("productinfo", "");
            String firstname = cleanData.getOrDefault("firstname", "");
            String email = cleanData.getOrDefault("email", "");

            // Get UDF fields - IMPORTANT: use empty string if not present
            String udf1 = cleanData.getOrDefault("udf1", "");
            String udf2 = cleanData.getOrDefault("udf2", "");
            String udf3 = cleanData.getOrDefault("udf3", "");
            String udf4 = cleanData.getOrDefault("udf4", "");
            String udf5 = cleanData.getOrDefault("udf5", "");

//            log.info("Processing payment - txnId: {}, status: {}, amount: {}", txnId, status, amount);
//            log.info("UDF Values - udf1: '{}', udf2: '{}', udf3: '{}', udf4: '{}', udf5: '{}'",
//                    udf1, udf2, udf3, udf4, udf5);

            // Find transaction
            WalletTransaction txn = transactionRepo.findByTxnId(txnId)
                    .orElseThrow(() -> new RuntimeException("Transaction not found: " + txnId));

            // Idempotency check
            if ("SUCCESS".equals(txn.getStatus())) {
                log.warn("Transaction already processed: {}", txnId);
                return ResponseEntity.ok("ALREADY_PROCESSED");
            }

            String hashString =
                    config.getSalt() + "|" +        // SALT
                            status + "|" +                   // status
                            "|||||||||" +                   // 10 empty fields (for udf2-5 + 6 additional fields)
                            udf1 + "|" +                     // udf1 only
                            email + "|" +                    // email
                            firstname + "|" +                // firstname
                            productInfo + "|" +              // productinfo
                            amount + "|" +                   // amount (keep as-is with decimals: 500.00)
                            txnId + "|" +                    // txnid
                            config.getKey();                 // key (last!)

//            log.info("Hash String for Response: {}", hashString);

            String calculatedHash = DigestUtils.sha512Hex(hashString);

//            log.info("Calculated Hash: {}", calculatedHash);
//            log.info("Received Hash: {}", receivedHash);

            // Verify hash
            if (!calculatedHash.equalsIgnoreCase(receivedHash)) {
//                log.error("Hash mismatch for txn {}", txnId);
//                log.error("Expected: {}", calculatedHash);
//                log.error("Got: {}", receivedHash);

                // Log the exact hash string for debugging
//                log.error("Hash string was: {}", hashString);

                txn.setStatus("HASH_MISMATCH");
                txn.setRemarks("Hash verification failed");
                transactionRepo.save(txn);
                return ResponseEntity.ok("INVALID_HASH");
            }

            log.info("Hash verification successful!");

            // Update transaction with PayU details
            txn.setMihpayid(mihpayid);
            txn.setPaymentMode(mode);
            txn.setBankRefNum(bankRefNum);
            txn.setCardHash(cardHash);
            txn.setGatewayResponse(objectMapper.writeValueAsString(cleanData));
            txn.setCompletedAt(LocalDateTime.now());

            // Check status and credit wallet
            if ("success".equalsIgnoreCase(status)) {
                walletService.credit(txn);
//                log.info("Payment successful: txnId={}, amount={}", txnId, txn.getAmount());
                return ResponseEntity.ok("SUCCESS");
            } else {
                txn.setStatus("FAILED");
                txn.setRemarks("Payment failed at gateway");
                transactionRepo.save(txn);
//                log.warn("Payment failed: txnId={}", txnId);
                return ResponseEntity.ok("PAYMENT_FAILED");
            }

        } catch (Exception e) {
            log.error("Error processing PayU callback", e);
            return ResponseEntity.ok("ERROR: " + e.getMessage());
        }
    }

    @PostMapping("/failure")
    public ResponseEntity<String> failure(@RequestParam Map<String, String> data) {
//        log.warn("=== PayU FAILURE Callback ===");
//        log.warn("Failure data: {}", data);

        String txnId = data.get("txnid");
        transactionRepo.findByTxnId(txnId)
                .ifPresent(txn -> {
                    txn.setStatus("FAILED");
                    txn.setRemarks("Payment failed: " + data.get("error_Message"));
                    txn.setCompletedAt(LocalDateTime.now());
                    try {
                        txn.setGatewayResponse(objectMapper.writeValueAsString(data));
                    } catch (Exception e) {
                        log.error("Error saving gateway response", e);
                    }
                    transactionRepo.save(txn);
                });

        return ResponseEntity.ok("FAILED");
    }
}