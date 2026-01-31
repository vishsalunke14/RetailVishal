package com.example.gstapp.controller.wallet;

import com.example.gstapp.config.WalletClient;
import com.example.gstapp.dto.wallet.PaymentInitRequest;
import com.example.gstapp.dto.wallet.PaymentInitResponse;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.model.Kyc.kyc;
import com.example.gstapp.repository.Kyc.KycRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.security.Principal;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/wallet")
@RequiredArgsConstructor
public class WalletController {

    private final WalletClient walletClient;
    private final UserRepository userRepository;
    private final KycRepository kycRepository;

    @PostMapping(value = "/topup", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<?> topup(Principal principal) {

        try {
            // 1. Get username from JWT token
            String username = principal.getName();

            // 2. Find user from database
            Optional<User> userOpt = userRepository.findByUsername(username);
            if (userOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(createErrorResponse("User not found"));
            }
            User user = userOpt.get();

//            // 3. Find KYC record
//            Optional<kyc> kycOpt = kycRepository.findByUserId(user.getId());
//            if (kycOpt.isEmpty()) {
//                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
//                        .body(createErrorResponse("KYC not submitted. Please complete KYC verification first."));
//            }
//
//            kyc kycRecord = kycOpt.get();
//
//            // 4. Validate KYC verification status
//            if (!isKycFullyVerified(kycRecord)) {
//                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
//                        .body(createKycStatusResponse(kycRecord));
//            }

            // 5. Create payment request with only userId
            PaymentInitRequest req = new PaymentInitRequest();
            req.setUserId(user.getId());
            req.setAmount(new BigDecimal("500"));
            req.setEmail(user.getEmail());
            req.setFirstname(user.getUsername());

            // 6. Call wallet service and get response
            PaymentInitResponse paymentResponse = walletClient.initiatePayment(req);

            // 7. Return the response
            return ResponseEntity.ok(paymentResponse);

        } catch (Exception e) {
            // Log the error
            System.err.println("Error in wallet topup: " + e.getMessage());
            e.printStackTrace();

            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(createErrorResponse("Payment initialization failed: " + e.getMessage()));
        }
    }

    @PostMapping(value = "/topup/custom", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<?> topupCustomAmount(
            Principal principal,
            @RequestParam BigDecimal amount) {

        try {
            // 1. Validate amount
            if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
                return ResponseEntity.badRequest()
                        .body(createErrorResponse("Invalid amount. Amount must be greater than 0"));
            }

            if (amount.compareTo(new BigDecimal("10")) < 0) {
                return ResponseEntity.badRequest()
                        .body(createErrorResponse("Minimum topup amount is ₹10"));
            }

            if (amount.compareTo(new BigDecimal("100000")) > 0) {
                return ResponseEntity.badRequest()
                        .body(createErrorResponse("Maximum topup amount is ₹1,00,000"));
            }

            // 2. Get username from JWT
            String username = principal.getName();

            // 3. Find user
            Optional<User> userOpt = userRepository.findByUsername(username);
            if (userOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(createErrorResponse("User not found"));
            }
            User user = userOpt.get();

//            // 4. Verify KYC
//            Optional<kyc> kycOpt = kycRepository.findByUserId(user.getId());
//            if (kycOpt.isEmpty() || !isKycFullyVerified(kycOpt.get())) {
//                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
//                        .body(createErrorResponse("KYC verification required. Please complete your KYC."));
//            }

            // 5. Create payment request
            PaymentInitRequest req = new PaymentInitRequest();
            req.setUserId(user.getId());
            req.setAmount(amount);
            req.setEmail(user.getEmail());
            req.setFirstname(user.getUsername());

            // 6. Call wallet service
            PaymentInitResponse paymentResponse = walletClient.initiatePayment(req);

            return ResponseEntity.ok(paymentResponse);

        } catch (Exception e) {
            System.err.println("Error in custom topup: " + e.getMessage());
            e.printStackTrace();

            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(createErrorResponse("Payment initialization failed: " + e.getMessage()));
        }
    }

    @GetMapping(value = "/kyc-status", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<?> checkKycStatus(Principal principal) {
        String username = principal.getName();

        Optional<User> userOpt = userRepository.findByUsername(username);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(createErrorResponse("User not found"));
        }

        User user = userOpt.get();
        Optional<kyc> kycOpt = kycRepository.findByUserId(user.getId());

        if (kycOpt.isEmpty()) {
            Map<String, Object> status = new HashMap<>();
            status.put("kycSubmitted", false);
            status.put("message", "KYC not submitted");
            return ResponseEntity.ok(status);
        }

        kyc kycRecord = kycOpt.get();
        Map<String, Object> status = new HashMap<>();
        status.put("kycSubmitted", true);
        status.put("aadhaarVerified", kycRecord.isAadhaarVerified());
        status.put("panVerified", kycRecord.getPanVerified() != null && kycRecord.getPanVerified());
        status.put("bankVerified", kycRecord.isBankVerified());
        status.put("fullyVerified", isKycFullyVerified(kycRecord));
        status.put("verificationStatus", kycRecord.getVerificationStatus());
        status.put("rejectionReason", kycRecord.getRejectionReason());

        return ResponseEntity.ok(status);
    }

    // Helper method to check if KYC is fully verified
    private boolean isKycFullyVerified(kyc kycRecord) {
        // Check if final verification is done
        if (kycRecord.getVerified() != null && kycRecord.getVerified()) {
            return true;
        }

        // Alternative: Check if all components are verified
        boolean aadhaarOk = kycRecord.isAadhaarVerified();
        boolean panOk = kycRecord.getPanVerified() != null && kycRecord.getPanVerified();
        boolean bankOk = kycRecord.isBankVerified();

        // Check verification status
        boolean statusOk = "APPROVED".equalsIgnoreCase(kycRecord.getVerificationStatus()) ||
                "VERIFIED".equalsIgnoreCase(kycRecord.getVerificationStatus());

        return aadhaarOk && panOk && bankOk && statusOk;
    }

    // Helper method to create detailed KYC status response
    private Map<String, Object> createKycStatusResponse(kyc kycRecord) {
        Map<String, Object> response = new HashMap<>();
        response.put("error", "KYC verification incomplete");
        response.put("timestamp", System.currentTimeMillis());

        Map<String, Boolean> details = new HashMap<>();
        details.put("aadhaarVerified", kycRecord.isAadhaarVerified());
        details.put("panVerified", kycRecord.getPanVerified() != null && kycRecord.getPanVerified());
        details.put("bankVerified", kycRecord.isBankVerified());

        response.put("verificationDetails", details);
        response.put("verificationStatus", kycRecord.getVerificationStatus());

        // Provide helpful message
        if (!kycRecord.isAadhaarVerified()) {
            response.put("message", "Aadhaar verification pending");
        } else if (kycRecord.getPanVerified() == null || !kycRecord.getPanVerified()) {
            response.put("message", "PAN verification pending");
        } else if (!kycRecord.isBankVerified()) {
            response.put("message", "Bank account verification pending");
        } else {
            response.put("message", "KYC verification in progress");
        }

        if (kycRecord.getRejectionReason() != null) {
            response.put("rejectionReason", kycRecord.getRejectionReason());
        }

        return response;
    }

    // Helper method to create simple error response
    private Map<String, String> createErrorResponse(String message) {
        Map<String, String> error = new HashMap<>();
        error.put("error", message);
        error.put("message", message);
        error.put("timestamp", String.valueOf(System.currentTimeMillis()));
        return error;
    }
}




//package com.example.gstapp.controller.wallet;
//
//import com.example.gstapp.config.WalletClient;
//import com.example.gstapp.dto.wallet.PaymentInitRequest;
//import com.example.gstapp.model.authentication.User;
//import com.example.gstapp.model.Kyc.kyc;
//import com.example.gstapp.repository.Kyc.KycRepository;
//import com.example.gstapp.repository.authentication.UserRepository;
//import lombok.RequiredArgsConstructor;
//import org.springframework.http.HttpStatus;
//import org.springframework.http.ResponseEntity;
//import org.springframework.web.bind.annotation.*;
//
//import java.math.BigDecimal;
//import java.security.Principal;
//import java.util.HashMap;
//import java.util.Map;
//import java.util.Optional;
//
//@RestController
//@RequestMapping("/api/wallet")
//@RequiredArgsConstructor
//public class WalletController {
//
//    private final WalletClient walletClient;
//    private final UserRepository userRepository;
//    private final KycRepository kycRepository;
//
//    @PostMapping("/topup")
//    public ResponseEntity<?> topup(Principal principal) {
//
//        String username = principal.getName();
//
//        Optional<User> userOpt = userRepository.findByUsername(username);
//        if (userOpt.isEmpty()) {
//            return ResponseEntity.status(HttpStatus.NOT_FOUND)
//                    .body(createErrorResponse("User not found"));
//        }
//        User user = userOpt.get();
//
//        Optional<kyc> kycOpt = kycRepository.findByUserId(user.getId());
//        if (kycOpt.isEmpty()) {
//            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
//                    .body(createErrorResponse("KYC not submitted. Please complete KYC verification first."));
//        }
//
//        kyc kycRecord = kycOpt.get();
//
//        if (!isKycFullyVerified(kycRecord)) {
//            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
//                    .body(createKycStatusResponse(kycRecord));
//        }
//
//        PaymentInitRequest req = new PaymentInitRequest();
//        req.setUserId(user.getId());
//        req.setAmount(new BigDecimal("500"));
//
//        try {
//            return ResponseEntity.ok(walletClient.initiatePayment(req));
//        } catch (Exception e) {
//            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
//                    .body(createErrorResponse("Payment initialization failed: " + e.getMessage()));
//        }
//    }
//
//    @PostMapping("/topup/custom")
//    public ResponseEntity<?> topupCustomAmount(
//            Principal principal,
//            @RequestParam BigDecimal amount) {
//
//        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
//            return ResponseEntity.badRequest()
//                    .body(createErrorResponse("Invalid amount. Amount must be greater than 0"));
//        }
//
//        if (amount.compareTo(new BigDecimal("10")) < 0) {
//            return ResponseEntity.badRequest()
//                    .body(createErrorResponse("Minimum topup amount is ₹10"));
//        }
//
//        if (amount.compareTo(new BigDecimal("100000")) > 0) {
//            return ResponseEntity.badRequest()
//                    .body(createErrorResponse("Maximum topup amount is ₹1,00,000"));
//        }
//
//        String username = principal.getName();
//
//        Optional<User> userOpt = userRepository.findByUsername(username);
//        if (userOpt.isEmpty()) {
//            return ResponseEntity.status(HttpStatus.NOT_FOUND)
//                    .body(createErrorResponse("User not found"));
//        }
//        User user = userOpt.get();
//        Optional<kyc> kycOpt = kycRepository.findByUserId(user.getId());
//        if (kycOpt.isEmpty() || !isKycFullyVerified(kycOpt.get())) {
//            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
//                    .body(createErrorResponse("KYC verification required. Please complete your KYC."));
//        }
//
//        PaymentInitRequest req = new PaymentInitRequest();
//        req.setUserId(user.getId());
//        req.setAmount(amount);
//
//        try {
//            return ResponseEntity.ok(walletClient.initiatePayment(req));
//        } catch (Exception e) {
//            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
//                    .body(createErrorResponse("Payment initialization failed: " + e.getMessage()));
//        }
//    }
//
//    @GetMapping("/kyc-status")
//    public ResponseEntity<?> checkKycStatus(Principal principal) {
//        String username = principal.getName();
//
//        Optional<User> userOpt = userRepository.findByUsername(username);
//        if (userOpt.isEmpty()) {
//            return ResponseEntity.status(HttpStatus.NOT_FOUND)
//                    .body(createErrorResponse("User not found"));
//        }
//
//        User user = userOpt.get();
//        Optional<kyc> kycOpt = kycRepository.findByUserId(user.getId());
//
//        if (kycOpt.isEmpty()) {
//            Map<String, Object> status = new HashMap<>();
//            status.put("kycSubmitted", false);
//            status.put("message", "KYC not submitted");
//            return ResponseEntity.ok(status);
//        }
//
//        kyc kycRecord = kycOpt.get();
//        Map<String, Object> status = new HashMap<>();
//        status.put("kycSubmitted", true);
//        status.put("aadhaarVerified", kycRecord.isAadhaarVerified());
//        status.put("panVerified", kycRecord.getPanVerified() != null && kycRecord.getPanVerified());
//        status.put("bankVerified", kycRecord.isBankVerified());
//        status.put("fullyVerified", isKycFullyVerified(kycRecord));
//        status.put("verificationStatus", kycRecord.getVerificationStatus());
//        status.put("rejectionReason", kycRecord.getRejectionReason());
//
//        return ResponseEntity.ok(status);
//    }
//
//    private boolean isKycFullyVerified(kyc kycRecord) {
//
//        if (kycRecord.getVerified() != null && kycRecord.getVerified()) {
//            return true;
//        }
//
//
//        boolean aadhaarOk = kycRecord.isAadhaarVerified();
//        boolean panOk = kycRecord.getPanVerified() != null && kycRecord.getPanVerified();
//        boolean bankOk = kycRecord.isBankVerified();
//
//
//        boolean statusOk = "APPROVED".equalsIgnoreCase(kycRecord.getVerificationStatus()) ||
//                "VERIFIED".equalsIgnoreCase(kycRecord.getVerificationStatus());
//
//        return aadhaarOk && panOk && bankOk && statusOk;
//    }
//
//
//    private Map<String, Object> createKycStatusResponse(kyc kycRecord) {
//        Map<String, Object> response = new HashMap<>();
//        response.put("error", "KYC verification incomplete");
//        response.put("timestamp", System.currentTimeMillis());
//
//        Map<String, Boolean> details = new HashMap<>();
//        details.put("aadhaarVerified", kycRecord.isAadhaarVerified());
//        details.put("panVerified", kycRecord.getPanVerified() != null && kycRecord.getPanVerified());
//        details.put("bankVerified", kycRecord.isBankVerified());
//
//        response.put("verificationDetails", details);
//        response.put("verificationStatus", kycRecord.getVerificationStatus());
//
//
//        if (!kycRecord.isAadhaarVerified()) {
//            response.put("message", "Aadhaar verification pending");
//        } else if (kycRecord.getPanVerified() == null || !kycRecord.getPanVerified()) {
//            response.put("message", "PAN verification pending");
//        } else if (!kycRecord.isBankVerified()) {
//            response.put("message", "Bank account verification pending");
//        } else {
//            response.put("message", "KYC verification in progress");
//        }
//
//        if (kycRecord.getRejectionReason() != null) {
//            response.put("rejectionReason", kycRecord.getRejectionReason());
//        }
//
//        return response;
//    }
//
//    private Map<String, String> createErrorResponse(String message) {
//        Map<String, String> error = new HashMap<>();
//        error.put("error", message);
//        error.put("timestamp", String.valueOf(System.currentTimeMillis()));
//        return error;
//    }
//}