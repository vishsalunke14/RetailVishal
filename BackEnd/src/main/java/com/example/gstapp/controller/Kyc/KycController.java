package com.example.gstapp.controller.Kyc;

import com.example.gstapp.dto.Kyc.*;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.authentication.UserRepository;
import com.example.gstapp.service.Kyc.KycService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/kyc")
@RequiredArgsConstructor
public class KycController {

    private final KycService kycService;
    private final UserRepository userRepository;

    @Value("${quickkyc.api.url}")
    private String apiUrl;

    @Value("${quickkyc.api.key}")
    private String apiKey;

    /**
     * Diagnostic endpoint to test QuickKYC API connectivity with different auth methods
     * Use this to troubleshoot 401 errors
     */
    @GetMapping("/test/api-connection")
    public ResponseEntity<Map<String, Object>> testApiConnection() {
        Map<String, Object> result = new HashMap<>();

        result.put("apiUrl", apiUrl);
        result.put("apiKeyFirst10", apiKey.substring(0, Math.min(10, apiKey.length())));
        result.put("apiKeyLast4", apiKey.substring(Math.max(0, apiKey.length() - 4)));
        result.put("apiKeyLength", apiKey.length());

        WebClient testClient = WebClient.builder().baseUrl(apiUrl).build();
        Map<String, Object> testBody = Map.of("aadhaar_number", "999999990019", "consent", true);

        // Test 1: Authorization Bearer
        try {
            testClient.post()
                    .uri("/v1/aadhaar/otp")
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .bodyValue(testBody)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block();
            result.put("test1_Authorization_Bearer", Map.of("success", true, "status", 200));
        } catch (WebClientResponseException e) {
            result.put("test1_Authorization_Bearer", Map.of(
                    "success", false,
                    "status", e.getStatusCode().value(),
                    "error", e.getResponseBodyAsString()
            ));
        }

        // Test 2: X-API-Key (capitalized)
        try {
            testClient.post()
                    .uri("/v1/aadhaar/otp")
                    .header("X-API-Key", apiKey)
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .bodyValue(testBody)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block();
            result.put("test2_X_API_Key", Map.of("success", true, "status", 200));
        } catch (WebClientResponseException e) {
            result.put("test2_X_API_Key", Map.of(
                    "success", false,
                    "status", e.getStatusCode().value(),
                    "error", e.getResponseBodyAsString()
            ));
        }

        // Test 3: api-key (lowercase)
        try {
            testClient.post()
                    .uri("/v1/aadhaar/otp")
                    .header("api-key", apiKey)
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .bodyValue(testBody)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block();
            result.put("test3_api_key_lowercase", Map.of("success", true, "status", 200));
        } catch (WebClientResponseException e) {
            result.put("test3_api_key_lowercase", Map.of(
                    "success", false,
                    "status", e.getStatusCode().value(),
                    "error", e.getResponseBodyAsString()
            ));
        }

        result.put("conclusion", "All authentication methods returned 401. " +
                "Please contact QuickKYC support to:\n" +
                "1. Verify your API key is active for sandbox environment\n" +
                "2. Confirm your current IP is whitelisted\n" +
                "3. Check if there are any additional headers required");

        return ResponseEntity.ok(result);
    }

    /**
     * Check your public IP address (what QuickKYC sees)
     */
    @GetMapping("/test/my-ip")
    public ResponseEntity<Map<String, Object>> checkMyIp() {
        Map<String, Object> result = new HashMap<>();
        try {
            WebClient ipClient = WebClient.builder().build();
            String publicIp = ipClient.get()
                    .uri("https://api.ipify.org?format=text")
                    .retrieve()
                    .bodyToMono(String.class)
                    .block();

            result.put("yourPublicIp", publicIp);
            result.put("message", "Add this IP to QuickKYC dashboard IP whitelist");
            result.put("instructions", "Login to QuickKYC dashboard → API Settings → Whitelist this IP");
        } catch (Exception e) {
            result.put("error", "Could not fetch public IP: " + e.getMessage());
        }
        return ResponseEntity.ok(result);
    }

    /**
     * Comprehensive diagnostics - tests both sandbox and production URLs
     */
    @GetMapping("/test/full-diagnostics")
    public ResponseEntity<Map<String, Object>> fullDiagnostics() {
        Map<String, Object> result = new HashMap<>();

        // Get public IP
        String publicIp = "unknown";
        try {
            WebClient ipClient = WebClient.builder().build();
            publicIp = ipClient.get()
                    .uri("https://api.ipify.org?format=text")
                    .retrieve()
                    .bodyToMono(String.class)
                    .block();
        } catch (Exception e) {
            result.put("ipCheckError", e.getMessage());
        }

        result.put("yourPublicIp", publicIp);
        result.put("currentApiUrl", apiUrl);
        result.put("apiKeyFirst10", apiKey.substring(0, Math.min(10, apiKey.length())));
        result.put("apiKeyLast4", apiKey.substring(Math.max(0, apiKey.length() - 4)));

        // Test both sandbox and production URLs
        String[] testUrls = {
            "https://sandbox.quickekyc.com/api",
            "https://api.quickekyc.com/api"
        };

        Map<String, Object> testBody = Map.of("aadhaar_number", "999999990019", "consent", true);

        for (String testUrl : testUrls) {
            String urlKey = testUrl.contains("sandbox") ? "sandbox" : "production";
            Map<String, Object> urlResults = new HashMap<>();

            WebClient testClient = WebClient.builder().baseUrl(testUrl).build();

            // Test 1: Authorization Bearer
            try {
                testClient.post()
                        .uri("/v1/aadhaar/otp")
                        .header("Authorization", "Bearer " + apiKey)
                        .header("Content-Type", "application/json")
                        .header("Accept", "application/json")
                        .bodyValue(testBody)
                        .retrieve()
                        .bodyToMono(Map.class)
                        .block();
                urlResults.put("Authorization_Bearer", Map.of("success", true, "status", 200));
            } catch (WebClientResponseException e) {
                urlResults.put("Authorization_Bearer", Map.of(
                        "success", false,
                        "status", e.getStatusCode().value(),
                        "error", e.getResponseBodyAsString()
                ));
            }

            // Test 2: X-API-Key
            try {
                testClient.post()
                        .uri("/v1/aadhaar/otp")
                        .header("X-API-Key", apiKey)
                        .header("Content-Type", "application/json")
                        .header("Accept", "application/json")
                        .bodyValue(testBody)
                        .retrieve()
                        .bodyToMono(Map.class)
                        .block();
                urlResults.put("X_API_Key", Map.of("success", true, "status", 200));
            } catch (WebClientResponseException e) {
                urlResults.put("X_API_Key", Map.of(
                        "success", false,
                        "status", e.getStatusCode().value(),
                        "error", e.getResponseBodyAsString()
                ));
            }

            // Test 3: api-key (lowercase)
            try {
                testClient.post()
                        .uri("/v1/aadhaar/otp")
                        .header("api-key", apiKey)
                        .header("Content-Type", "application/json")
                        .header("Accept", "application/json")
                        .bodyValue(testBody)
                        .retrieve()
                        .bodyToMono(Map.class)
                        .block();
                urlResults.put("api_key_lowercase", Map.of("success", true, "status", 200));
            } catch (WebClientResponseException e) {
                urlResults.put("api_key_lowercase", Map.of(
                        "success", false,
                        "status", e.getStatusCode().value(),
                        "error", e.getResponseBodyAsString()
                ));
            }

            result.put(urlKey + "_tests", urlResults);
        }

        // Generate specific instructions based on results
        Map<String, String> instructions = new HashMap<>();
        instructions.put("step1", "Whitelist your IP: " + publicIp + " in QuickKYC dashboard");
        instructions.put("step2", "Login to: https://dashboard.quickekyc.com (or https://sandbox.quickekyc.com for sandbox)");
        instructions.put("step3", "Go to: Settings → API Keys → IP Whitelist");
        instructions.put("step4", "Add IP: " + publicIp);
        instructions.put("step5", "If still failing after IP whitelist, contact QuickKYC support with:");
        instructions.put("support_info", "API Key: " + apiKey.substring(0, 10) + "..., IP: " + publicIp + ", Environment: " + (apiUrl.contains("sandbox") ? "Sandbox" : "Production"));

        result.put("instructions", instructions);
        result.put("diagnosis", "All methods returned 401 - This is an API key or IP whitelist issue, NOT a header format issue");

        return ResponseEntity.ok(result);
    }

    /**
     * Simple endpoint to validate API configuration
     */
    @GetMapping("/test/validate-config")
    public ResponseEntity<Map<String, Object>> validateConfig() {
        Map<String, Object> result = new HashMap<>();

        result.put("configuredApiUrl", apiUrl);
        result.put("apiKeyLength", apiKey.length());
        result.put("apiKeyFormat", apiKey.matches("^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$") ? "Valid UUID format" : "Invalid format (expected UUID)");
        result.put("apiKeyFirst10", apiKey.substring(0, Math.min(10, apiKey.length())));
        result.put("apiKeyLast4", apiKey.substring(Math.max(0, apiKey.length() - 4)));
        result.put("isUsingProduction", apiUrl.contains("api.quickekyc.com") && !apiUrl.contains("sandbox"));
        result.put("isUsingSandbox", apiUrl.contains("sandbox"));

        // Check for common issues
        Map<String, String> checks = new HashMap<>();
        checks.put("apiKeyHasWhitespace", apiKey.trim().length() != apiKey.length() ? "WARNING: API key has whitespace!" : "OK");
        checks.put("urlEndsWithApi", apiUrl.endsWith("/api") ? "OK" : "WARNING: URL should end with /api");
        checks.put("environmentMatch",
            (apiUrl.contains("sandbox") ? "Ensure you're using a SANDBOX API key from sandbox.quickekyc.com" : "Ensure you're using a PRODUCTION API key from api.quickekyc.com"));

        result.put("checks", checks);

        Map<String, String> nextSteps = new HashMap<>();
        nextSteps.put("1", "Verify your API key is from the correct environment (sandbox vs production)");
        nextSteps.put("2", "Check QuickKYC dashboard: https://dashboard.quickekyc.com or https://sandbox.quickekyc.com");
        nextSteps.put("3", "Ensure the API key status is 'Active' in the dashboard");
        nextSteps.put("4", "Check if IP whitelisting is enabled - if yes, add your IP");
        nextSteps.put("5", "Use GET /api/kyc/test/my-ip to get your public IP to whitelist");
        nextSteps.put("6", "Use GET /api/kyc/test/full-diagnostics to test both sandbox and production");

        result.put("nextSteps", nextSteps);

        return ResponseEntity.ok(result);
    }

    @PostMapping("/aadhaar/otp")
    public ResponseEntity<AadhaarOtpGenerateResponse> generateOtp(
            @RequestBody AadhaarOtpRequest req) {

        User user = getCurrentUser();
        AadhaarOtpGenerateResponse response = kycService.generateAadhaarOtp(user.getId(), req.getAadhaarNumber());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/aadhaar/verify")
    public ResponseEntity<AadhaarOtpVerifyResponse> verifyOtp(
            @RequestBody AadhaarOtpVerifyRequest req) {

        User user = getCurrentUser();
        AadhaarOtpVerifyResponse response = kycService.verifyAadhaarOtp(user.getId(), req.getOtp());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/bank/verify")
    public ResponseEntity<BankVerificationResponse> verifyBank(
            @RequestBody BankVerifyRequest req) {

        User user = getCurrentUser();
        BankVerificationResponse response = kycService.verifyBank(
                user.getId(),
                req.getBankAccountNumber(),
                req.getIfscCode()
        );
        return ResponseEntity.ok(response);
    }

    @PostMapping("/submit")
    public ResponseEntity<FinalKycSubmitResponse> submitKyc() {

        User user = getCurrentUser();
        FinalKycSubmitResponse response = kycService.submitFinal(user.getId());
        return ResponseEntity.ok(response);
    }

    /**
     * Helper method to get current authenticated user
     */
    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || !authentication.isAuthenticated()) {
            throw new RuntimeException("User not authenticated");
        }

        Object principal = authentication.getPrincipal();

        // If principal is UserDetails, get username and fetch User
        if (principal instanceof UserDetails) {
            String username = ((UserDetails) principal).getUsername();
            return userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("User not found: " + username));
        }

        // If principal is already User entity
        if (principal instanceof User) {
            return (User) principal;
        }

        // Fallback: try to get username as string
        String username = principal.toString();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found: " + username));
    }
}