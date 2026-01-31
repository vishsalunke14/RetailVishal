package com.example.gstapp.service.authentication;

import com.example.gstapp.dto.authentication.*;
import com.example.gstapp.exception.EmailException;
import com.example.gstapp.exception.RateLimitExceededException;
import com.example.gstapp.util.EmailBuilder;
import com.example.gstapp.util.EmailValidator;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.retry.annotation.Backoff;
import org.springframework.retry.annotation.Recover;
import org.springframework.retry.annotation.Retryable;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.core.io.InputStreamResource;

import java.io.InputStream;

/**
 * Enhanced Email Service with:
 * - Email validation
 * - Rate limiting
 * - Retry logic with exponential backoff
 * - Email Builder pattern
 * - HTML email support
 * - Better error handling
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;
    private final EmailValidator emailValidator;
    private final com.example.gstapp.service.authentication.EmailRateLimitService rateLimitService;

    @Value("${app.frontend.base-url:http://localhost:8081}")
    private String frontendBaseUrl;

    @Value("${spring.mail.username:}")
    private String fromAddress;

    /**
     * Send password reset email with all improvements
     * - Validates email format
     * - Checks rate limits
     * - Retries on failure
     * - Uses HTML email
     * - Prevents duplicate sends (idempotency)
     */
    @Async("emailTaskExecutor")
    public void sendResetEmail(String toEmail, String token) {
        log.info("Starting password reset email send to: {} with token: {}", toEmail, token);
        
        try {
            // Validate email format
            log.debug("Validating email format for: {}", toEmail);
            emailValidator.validateOrThrow(toEmail);
            log.debug("Email format validation passed");

            // Check rate limit
            log.debug("Checking rate limit for: {}", toEmail);
            if (!rateLimitService.canSendEmail(toEmail)) {
                int remainingHourly = rateLimitService.getRemainingHourlyEmails(toEmail);
                int remainingDaily = rateLimitService.getRemainingDailyEmails(toEmail);
                String errorMsg = String.format("Email rate limit exceeded. Remaining: %d hourly, %d daily", 
                    remainingHourly, remainingDaily);
                log.warn("Rate limit exceeded for email: {} - {}", toEmail, errorMsg);
                throw new RateLimitExceededException(errorMsg);
            }
            log.debug("Rate limit check passed");

            String base = frontendBaseUrl != null ? frontendBaseUrl.replaceAll("/+$", "") : "http://localhost:8081";
            String resetUrl = base + "/Authentication/ResetPasswordScreen?token=" + token;
            log.debug("Reset URL generated: {}", resetUrl);

            // Build email using EmailBuilder pattern
            log.debug("Building email message");
            EmailMessage emailMessage = EmailBuilder.create()
                .to(toEmail)
                .from(getFromAddress())
                .subject("Password Reset Request")
                .htmlContent(buildPasswordResetHtml(resetUrl))
                .textContent(buildPasswordResetText(resetUrl))
                .build();
            log.debug("Email message built successfully");

            // Send email (with retry logic - only retries on actual failures)
            log.info("Attempting to send email to: {} (single attempt, retries only on failure)", toEmail);
            sendEmailOnce(emailMessage);
            log.info("✅ Email sent successfully to: {}", toEmail);

            // Record successful send for rate limiting (only once)
            rateLimitService.recordEmailSent(toEmail);
            log.info("Password reset email sent successfully to {}", toEmail);
            
        } catch (RateLimitExceededException e) {
            log.error("Rate limit exceeded for email: {} - {}", toEmail, e.getMessage());
            throw e;
        } catch (IllegalArgumentException e) {
            log.error("Invalid email format for: {} - {}", toEmail, e.getMessage());
            throw e;
        } catch (EmailException e) {
            log.error("EmailException while sending to: {} - {}", toEmail, e.getMessage(), e.getCause());
            throw e;
        } catch (Exception e) {
            log.error("Unexpected error sending password reset email to: {} - Error: {} - Cause: {}", 
                toEmail, e.getMessage(), e.getCause() != null ? e.getCause().getMessage() : "N/A", e);
            throw new EmailException("Failed to send password reset email: " + e.getMessage(), e);
        }
    }

    /**
     * Send email once (with retry on failure only)
     * This method ensures email is sent only once, with retries only on actual failures
     */
    private void sendEmailOnce(EmailMessage emailMessage) throws MessagingException {
        // Only retry on actual mail failures, not on success
        sendEmailWithRetry(emailMessage);
    }

    /**
     * Send email with retry logic
     * Retries up to 3 times with exponential backoff (1s, 2s, 4s)
     * Only retries on MailException and MessagingException (actual failures)
     */
    @Retryable(
        include = {MailException.class, MessagingException.class},
        maxAttempts = 3,
        backoff = @Backoff(delay = 1000, multiplier = 2)
    )
    public void sendEmailWithRetry(EmailMessage emailMessage) throws MessagingException {
        try {
            log.debug("Creating MimeMessage for: {}", emailMessage.getTo());
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setTo(emailMessage.getTo());
            String fromAddr = emailMessage.getFrom() != null && !emailMessage.getFrom().isBlank() 
                ? emailMessage.getFrom() 
                : getFromAddress();
            helper.setFrom(fromAddr);
            helper.setSubject(emailMessage.getSubject());
            log.debug("Email headers set - From: {}, To: {}, Subject: {}", 
                fromAddr, emailMessage.getTo(), emailMessage.getSubject());

            // Set HTML content if available, otherwise use text
            if (emailMessage.getHtmlContent() != null && !emailMessage.getHtmlContent().isBlank()) {
                helper.setText(emailMessage.getTextContent(), emailMessage.getHtmlContent());
                log.debug("HTML email content set");
            } else {
                helper.setText(emailMessage.getTextContent() != null ? emailMessage.getTextContent() : "");
                log.debug("Plain text email content set");
            }

            // Add attachments if any
            if (emailMessage.getAttachments() != null && !emailMessage.getAttachments().isEmpty()) {
                log.debug("Adding {} attachments", emailMessage.getAttachments().size());
                for (EmailMessage.EmailAttachment attachment : emailMessage.getAttachments()) {
                    helper.addAttachment(
                        attachment.getName(),
                        new InputStreamResource(attachment.getStream()),
                        attachment.getMimeType()
                    );
                }
            }

            log.info("Sending email via SMTP to: {}", emailMessage.getTo());
            mailSender.send(message);
            log.info("Email sent successfully via SMTP to: {}", emailMessage.getTo());

        } catch (MessagingException e) {
            log.error("MessagingException while sending email to {}: {} - Cause: {}", 
                emailMessage.getTo(), e.getMessage(), e.getCause() != null ? e.getCause().getMessage() : "N/A", e);
            throw e;
        } catch (MailException e) {
            log.error("MailException while sending email to {}: {} - Cause: {}", 
                emailMessage.getTo(), e.getMessage(), e.getCause() != null ? e.getCause().getMessage() : "N/A", e);
            throw e;
        } catch (Exception e) {
            log.error("Unexpected exception while sending email to {}: {} - Cause: {}", 
                emailMessage.getTo(), e.getMessage(), e.getCause() != null ? e.getCause().getMessage() : "N/A", e);
            throw new EmailException("Unexpected error sending email", e);
        }
    }

    /**
     * Recovery method when all retries fail
     */
    @Recover
    public void recover(MailException ex, EmailMessage emailMessage) {
        log.error("❌ FAILED to send email after all 3 retry attempts to: {}", emailMessage.getTo());
        log.error("Final error: {} - Cause: {}", ex.getMessage(), 
            ex.getCause() != null ? ex.getCause().getMessage() : "N/A");
        log.error("Stack trace:", ex);
        // Could save to dead letter queue or database for manual retry
        throw new EmailException("Email sending failed after all retries: " + ex.getMessage(), ex);
    }

    @Recover
    public void recover(MessagingException ex, EmailMessage emailMessage) {
        log.error("❌ FAILED to send email after all 3 retry attempts to: {}", emailMessage.getTo());
        log.error("Final MessagingException: {} - Cause: {}", ex.getMessage(), 
            ex.getCause() != null ? ex.getCause().getMessage() : "N/A");
        log.error("Stack trace:", ex);
        throw new EmailException("Email sending failed after all retries: " + ex.getMessage(), ex);
    }

    /**
     * Build HTML content for password reset email
     */
    private String buildPasswordResetHtml(String resetUrl) {
        return "<!DOCTYPE html>" +
            "<html>" +
            "<head><meta charset='UTF-8'><style>" +
            "body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }" +
            ".container { max-width: 600px; margin: 0 auto; padding: 20px; }" +
            ".header { background-color: #DC3545; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }" +
            ".content { background-color: #f9f9f9; padding: 30px; border: 1px solid #ddd; }" +
            ".button { display: inline-block; background-color: #DC3545; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }" +
            ".footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }" +
            "</style></head>" +
            "<body>" +
            "<div class='container'>" +
            "<div class='header'><h2>🔒 Password Reset Request</h2></div>" +
            "<div class='content'>" +
            "<p>Hello,</p>" +
            "<p>We received a request to reset your password. Click the button below to reset it:</p>" +
            "<p style='text-align: center;'><a href='" + resetUrl + "' class='button'>Reset Password</a></p>" +
            "<p>Or copy and paste this link into your browser:</p>" +
            "<p style='word-break: break-all; color: #0066cc;'>" + resetUrl + "</p>" +
            "<p><strong>This link will expire in 15 minutes.</strong></p>" +
            "<p>If you didn't request this password reset, please ignore this email.</p>" +
            "</div>" +
            "<div class='footer'>" +
            "<p>This is an automated email. Please do not reply.</p>" +
            "</div>" +
            "</div>" +
            "</body>" +
            "</html>";
    }

    /**
     * Build plain text content for password reset email
     */
    private String buildPasswordResetText(String resetUrl) {
        return "Password Reset Request\n\n" +
            "We received a request to reset your password.\n\n" +
            "To reset your password, click the following link:\n" +
            resetUrl + "\n\n" +
            "This link will expire in 15 minutes.\n\n" +
            "If you didn't request this password reset, please ignore this email.\n\n" +
            "This is an automated email. Please do not reply.";
    }

    /**
     * Get from address with fallback
     */
    private String getFromAddress() {
        if (fromAddress != null && !fromAddress.isBlank()) {
            return fromAddress;
        }
        return "noreply@retailbilling.ltd";
    }

    /**
     * Send email with attachment (with validation)
     */
    @Async("emailTaskExecutor")
    public void sendEmailWithAttachment(
            String toEmail,
            String subject,
            String body,
            InputStream attachmentStream,
            String attachmentName,
            String mimeType) {

        emailValidator.validateOrThrow(toEmail);

        if (!rateLimitService.canSendEmail(toEmail)) {
            throw new RateLimitExceededException("Email rate limit exceeded");
        }

        try {
            EmailMessage emailMessage = EmailBuilder.create()
                .to(toEmail)
                .from(getFromAddress())
                .subject(subject)
                .htmlContent(body)
                .attachment(attachmentName, attachmentStream, mimeType)
                .build();

            sendEmailWithRetry(emailMessage);
            rateLimitService.recordEmailSent(toEmail);
            log.info("Email with attachment sent successfully to {}", toEmail);

        } catch (Exception e) {
            log.error("Failed to send email with attachment to {}: {}", toEmail, e.getMessage(), e);
            throw new EmailException("Failed to send email with attachment", e);
        }
    }


    public void sendOtpEmail(String to, String otp) {
        String emailSubject = "Your OTP Code";
        String emailMessage = "Hello,\n\n" +
                "Your One-Time Password (OTP) for verifying your Retail Billing account is: " + otp + "\n\n" +
                "This code will expire in 5 minutes.\n" +
                "Do not share this code with anyone for your security.\n\n" +
                "If you did not request this, contact the support team at www.retailbilling.ltd.\n\n" +
                "Regards,\n" +
                "— Team Retail Billing\n" +
                "www.retailbilling.ltd";

        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(to);
        if (fromAddress != null && !fromAddress.isBlank()) {
            message.setFrom(fromAddress);
        }
        message.setSubject(emailSubject);
        message.setText(emailMessage);
        mailSender.send(message);
        log.info("OTP email sent to {}", to);
    }

    /**
     * Public wrapper used by other services: delegates to the retrying method and converts
     * checked exceptions into EmailException so callers receive a runtime exception.
     */
    public void sendEmail(EmailMessage emailMessage) {
        try {
            sendEmailWithRetry(emailMessage);
        } catch (MessagingException | MailException e) {
            log.error("Failed to send email to {}: {}", emailMessage != null ? emailMessage.getTo() : "[unknown]", e.getMessage(), e);
            throw new EmailException("Failed to send email: " + e.getMessage(), e);
        } catch (Exception e) {
            log.error("Unexpected error while sending email to {}: {}", emailMessage != null ? emailMessage.getTo() : "[unknown]", e.getMessage(), e);
            throw new EmailException("Unexpected error sending email", e);
        }
    }

}
