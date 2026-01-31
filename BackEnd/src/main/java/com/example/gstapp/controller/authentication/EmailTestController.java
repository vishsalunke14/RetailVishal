package com.example.gstapp.controller.authentication;

import com.example.gstapp.service.authentication.EmailService;
import com.example.gstapp.util.EmailValidator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Test controller for email functionality
 * Use this to test email sending and diagnose issues
 * TODO: Remove or secure this endpoint in production
 */
@Slf4j
@RestController
@RequestMapping("/api/v1/test/email")
@RequiredArgsConstructor
public class EmailTestController {

    private final EmailService emailService;
    private final EmailValidator emailValidator;

    /**
     * Test email sending endpoint
     * POST /api/v1/test/email/send
     * Body: {"email": "test@example.com", "token": "test-token-123"}
     */
    @PostMapping("/send")
    public ResponseEntity<Map<String, Object>> testEmail(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        String token = request.getOrDefault("token", "test-token-" + System.currentTimeMillis());

        log.info("Testing email send to: {}", email);

        try {
            // Validate email
            if (!emailValidator.isValid(email)) {
                return ResponseEntity.badRequest()
                    .body(Map.of(
                        "success", false,
                        "error", "Invalid email format",
                        "email", email
                    ));
            }

            // Send test email
            emailService.sendResetEmail(email, token);

            return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Test email sent successfully",
                "email", email,
                "note", "Check your inbox and spam folder"
            ));

        } catch (Exception e) {
            log.error("Test email failed: {}", e.getMessage(), e);
            return ResponseEntity.status(500)
                .body(Map.of(
                    "success", false,
                    "error", e.getMessage(),
                    "errorType", e.getClass().getSimpleName(),
                    "email", email
                ));
        }
    }

    /**
     * Validate email format
     * GET /api/v1/test/email/validate?email=test@example.com
     */
    @GetMapping("/validate")
    public ResponseEntity<Map<String, Object>> validateEmail(@RequestParam String email) {
        boolean isValid = emailValidator.isValid(email);
        return ResponseEntity.ok(Map.of(
            "email", email,
            "valid", isValid
        ));
    }
}

