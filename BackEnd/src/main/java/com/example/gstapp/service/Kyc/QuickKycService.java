package com.example.gstapp.service.Kyc;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import java.util.Map;

/**
 * QuickKYC Integration Service
 *
 * Base URL: https://api.quickekyc.com/api/v1
 * API Documentation: https://docs.quickekyc.com
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class QuickKycService {

    private final WebClient webClient;

    @Value("${quickkyc.api.key}")
    private String apiKey;

    /**
     * Generate Aadhaar OTP
     * Endpoint: POST /v1/aadhaar-v2/generate-otp
     */
    public Map<String, Object> generateAadhaarOtp(String aadhaarNumber) {
        try {
            log.info("📱 Generating OTP for Aadhaar: {}****", aadhaarNumber.substring(0, 4));

            Map<String, Object> requestBody = Map.of(
                    "key", apiKey.trim(),
                    "id_number", aadhaarNumber
            );

            Map<String, Object> response = webClient.post()
                    .uri("/v1/aadhaar-v2/generate-otp")
                    .bodyValue(requestBody)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block();

            log.debug("QuickKYC Response: {}", response);

            String status = (String) response.get("status");
            if ("success".equals(status)) {
                log.info("✅ OTP sent successfully");
            } else {
                log.error("❌ OTP generation failed: {}", response.get("message"));
            }

            return response;

        } catch (WebClientResponseException e) {
            log.error("❌ OTP generation failed - Status: {}, Body: {}",
                    e.getStatusCode(), e.getResponseBodyAsString());
            throw new RuntimeException("Failed to generate OTP: " + e.getResponseBodyAsString(), e);
        } catch (Exception e) {
            log.error("❌ Unexpected error", e);
            throw new RuntimeException("Network error: " + e.getMessage(), e);
        }
    }

    /**
     * Verify Aadhaar OTP
     * Endpoint: POST /v1/aadhaar-v2/submit-otp
     */
    public Map<String, Object> verifyAadhaarOtp(String requestId, String otp) {
        try {
            log.info("🔐 Verifying OTP for Request ID: {}", requestId);

            Map<String, Object> requestBody = Map.of(
                    "key", apiKey.trim(),
                    "request_id", requestId,
                    "otp", otp
            );

            Map<String, Object> response = webClient.post()
                    .uri("/v1/aadhaar-v2/submit-otp")
                    .bodyValue(requestBody)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block();

            log.debug("QuickKYC Response: {}", response);

            String status = (String) response.get("status");
            if ("success".equals(status)) {
                log.info("✅ OTP verified successfully");
            } else {
                log.error("❌ OTP verification failed: {}", response.get("message"));
            }

            return response;

        } catch (WebClientResponseException e) {
            log.error("❌ OTP verification failed - Status: {}, Body: {}",
                    e.getStatusCode(), e.getResponseBodyAsString());
            throw new RuntimeException("OTP verification failed: " + e.getResponseBodyAsString(), e);
        } catch (Exception e) {
            log.error("❌ Unexpected error", e);
            throw new RuntimeException("Verification failed: " + e.getMessage(), e);
        }
    }

    /**
     * Verify Bank Account
     * Endpoint: POST /v1/bank/verify
     */
    public Map<String, Object> verifyBank(String accountNumber, String ifsc) {
        try {
            log.info("🏦 Verifying Bank Account");

            Map<String, Object> requestBody = Map.of(
                    "key", apiKey.trim(),
                    "id_number", accountNumber,
                    "ifsc", ifsc
            );

            Map<String, Object> response = webClient.post()
                    .uri("/v1/bank-verification")
                    .bodyValue(requestBody)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block();

            log.info(" Bank verification response received");
            return response;

        } catch (WebClientResponseException e) {
            log.error(" Bank verification failed - Status: {}, Body: {}",
                    e.getStatusCode(), e.getResponseBodyAsString());
            throw new RuntimeException("Bank verification failed: " + e.getResponseBodyAsString(), e);
        } catch (Exception e) {
            log.error(" Unexpected error", e);
            throw new RuntimeException("Bank verification failed: " + e.getMessage(), e);
        }
    }
}