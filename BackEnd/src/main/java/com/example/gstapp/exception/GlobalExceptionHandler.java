package com.example.gstapp.exception;

import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.util.HtmlUtils; // Imported for XSS protection

import jakarta.servlet.http.HttpServletRequest;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Global exception handler for the entire application.
 * Updated with HtmlUtils.htmlEscape() to prevent Reflected XSS.
 */
@Slf4j
@ControllerAdvice
public class GlobalExceptionHandler {

    private static final String TOKEN_EXPIRED = "expired password reset token";
    private static final String TOKEN_INVALID = "invalid password reset token";

    /**
     * Helper to safely get the request URI.
     * Prevents XSS if the URI itself contains a script.
     */
    private String getSafePath(HttpServletRequest request) {
        return HtmlUtils.htmlEscape(request.getRequestURI());
    }

    /**
     * Handles all AppException subclasses.
     * Sanitizes the custom error message.
     */
    @ExceptionHandler(AppException.class)
    public ResponseEntity<ErrorResponse> handleAppException(AppException ex, HttpServletRequest request) {
        // Sanitize the message before returning it
        String safeMessage = HtmlUtils.htmlEscape(ex.getMessage());

        if (ex.getStatus().is5xxServerError()) {
            log.error("Application exception [{}]: {} - Path: {}",
                    ex.getErrorCode(), ex.getMessage(), request.getRequestURI(), ex);
        } else {
            log.warn("Application exception [{}]: {} - Path: {}",
                    ex.getErrorCode(), ex.getMessage(), request.getRequestURI());
        }
        return ResponseEntity
                .status(ex.getStatus())
                .body(ErrorResponse.of(ex.getStatus(), ex.getErrorCode(), safeMessage, getSafePath(request)));
    }

    /**
     * Handles validation errors from @Valid.
     * Sanitizes field names and validation messages.
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidationExceptions(
            MethodArgumentNotValidException ex, HttpServletRequest request) {
        Map<String, String> details = new LinkedHashMap<>();
        for (FieldError error : ex.getBindingResult().getFieldErrors()) {
            // Sanitize both the field name and the message
            String safeField = HtmlUtils.htmlEscape(error.getField());
            String safeMessage = error.getDefaultMessage() != null ? HtmlUtils.htmlEscape(error.getDefaultMessage()) : "Invalid value";
            details.putIfAbsent(safeField, safeMessage);
        }
        log.warn("Validation failed for path {}: {}", request.getRequestURI(), details);
        ErrorResponse response = ErrorResponse.of(
                HttpStatus.BAD_REQUEST,
                "VALIDATION_ERROR",
                "Validation failed",
                details,
                getSafePath(request)
        );
        return ResponseEntity.badRequest().body(response);
    }

    /**
     * Handles constraint violations.
     * Sanitizes property paths and messages.
     */
    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ErrorResponse> handleConstraintViolation(
            ConstraintViolationException ex, HttpServletRequest request) {
        Map<String, String> details = new LinkedHashMap<>();
        ex.getConstraintViolations().forEach(violation -> {
            String safePath = HtmlUtils.htmlEscape(violation.getPropertyPath().toString());
            String safeMsg = HtmlUtils.htmlEscape(violation.getMessage());
            details.putIfAbsent(safePath, safeMsg);
        });

        log.warn("Constraint violation for path {}: {}", request.getRequestURI(), details);
        ErrorResponse response = ErrorResponse.of(
                HttpStatus.BAD_REQUEST,
                "VALIDATION_ERROR",
                "Validation failed",
                details,
                getSafePath(request)
        );
        return ResponseEntity.badRequest().body(response);
    }

    /**
     * Handles missing request parameters.
     * Sanitizes the parameter name.
     */
    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<ErrorResponse> handleMissingParameter(
            MissingServletRequestParameterException ex, HttpServletRequest request) {
        String safeParamName = HtmlUtils.htmlEscape(ex.getParameterName());
        String message = String.format("Required parameter '%s' is missing", safeParamName);

        log.warn("Missing parameter for path {}: {}", request.getRequestURI(), message);
        return ResponseEntity
                .badRequest()
                .body(ErrorResponse.of(HttpStatus.BAD_REQUEST, "MISSING_PARAMETER", message, getSafePath(request)));
    }

    /**
     * Handles type mismatch.
     * Sanitizes the parameter name.
     */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> handleTypeMismatch(
            MethodArgumentTypeMismatchException ex, HttpServletRequest request) {
        String safeParamName = HtmlUtils.htmlEscape(ex.getName());
        String safeType = ex.getRequiredType() != null ? HtmlUtils.htmlEscape(ex.getRequiredType().getSimpleName()) : "unknown";
        String message = String.format("Parameter '%s' should be of type %s", safeParamName, safeType);

        log.warn("Type mismatch for path {}: {}", request.getRequestURI(), message);
        return ResponseEntity
                .badRequest()
                .body(ErrorResponse.of(HttpStatus.BAD_REQUEST, "TYPE_MISMATCH", message, getSafePath(request)));
    }

    /**
     * Handles malformed JSON.
     * Message is static, so it is safe.
     */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleMessageNotReadable(
            HttpMessageNotReadableException ex, HttpServletRequest request) {
        String message = "Malformed JSON request body";
        log.warn("Malformed request body for path {}: {}", request.getRequestURI(), ex.getMessage());
        return ResponseEntity
                .badRequest()
                .body(ErrorResponse.of(HttpStatus.BAD_REQUEST, "MALFORMED_REQUEST", message, getSafePath(request)));
    }

    /**
     * Handles 404 Not Found.
     * CRITICAL: Sanitizes the Request URL which often contains the payload in XSS attacks.
     */
    @ExceptionHandler(NoHandlerFoundException.class)
    public ResponseEntity<ErrorResponse> handleNoHandlerFound(
            NoHandlerFoundException ex, HttpServletRequest request) {
        // Sanitize the URL embedded in the message
        String safeUrl = HtmlUtils.htmlEscape(ex.getRequestURL());
        String message = String.format("No handler found for %s %s", ex.getHttpMethod(), safeUrl);

        log.warn("No handler found: {}", message);
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(ErrorResponse.of(HttpStatus.NOT_FOUND, "ENDPOINT_NOT_FOUND", message, getSafePath(request)));
    }

    /**
     * Handles UsernameNotFoundException.
     * Sanitizes the message (which usually contains the username).
     */
    @ExceptionHandler(UsernameNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleUsernameNotFoundException(
            UsernameNotFoundException ex, HttpServletRequest request) {
        String safeMessage = HtmlUtils.htmlEscape(ex.getMessage());
        log.warn("User not found: {}", ex.getMessage());
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(ErrorResponse.of(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", safeMessage, getSafePath(request)));
    }

    /**
     * Handles IllegalArgumentException.
     * Sanitizes the exception message before returning.
     */
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponse> handleIllegalArgumentException(
            IllegalArgumentException ex, HttpServletRequest request) {
        String msg = ex.getMessage() != null ? ex.getMessage() : "Bad request";

        // Sanitize message first
        String safeMsg = HtmlUtils.htmlEscape(msg);
        String lowerMsg = safeMsg.toLowerCase();

        if (lowerMsg.contains(TOKEN_EXPIRED)) {
            return ResponseEntity
                    .status(HttpStatus.GONE)
                    .body(ErrorResponse.of(HttpStatus.GONE, "PASSWORD_TOKEN_EXPIRED",
                            "Expired password reset token", getSafePath(request)));
        }
        if (lowerMsg.contains(TOKEN_INVALID)) {
            return ResponseEntity
                    .badRequest()
                    .body(ErrorResponse.of(HttpStatus.BAD_REQUEST, "PASSWORD_TOKEN_INVALID",
                            "Invalid password reset token", getSafePath(request)));
        }
        log.warn("Illegal argument for path {}: {}", request.getRequestURI(), msg);
        return ResponseEntity
                .badRequest()
                .body(ErrorResponse.of(HttpStatus.BAD_REQUEST, "ILLEGAL_ARGUMENT", safeMsg, getSafePath(request)));
    }

    /**
     * Handles ResponseStatusException.
     * Sanitizes the reason string.
     */
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ErrorResponse> handleResponseStatusException(
            ResponseStatusException ex, HttpServletRequest request) {
        log.warn("Response status exception for path {}: {}", request.getRequestURI(), ex.getReason());
        HttpStatus status = HttpStatus.resolve(ex.getStatusCode().value());
        if (status == null) {
            status = HttpStatus.INTERNAL_SERVER_ERROR;
        }

        String safeReason = ex.getReason() != null ? HtmlUtils.htmlEscape(ex.getReason()) : "An error occurred";

        return ResponseEntity
                .status(status)
                .body(ErrorResponse.of(status, "HTTP_ERROR", safeReason, getSafePath(request)));
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ErrorResponse> handleAuthenticationException(
            AuthenticationException ex, HttpServletRequest request) {
        log.warn("Authentication failed for path {}: {}", request.getRequestURI(), ex.getMessage());
        return ResponseEntity
                .status(HttpStatus.UNAUTHORIZED)
                .body(ErrorResponse.of(HttpStatus.UNAUTHORIZED, "AUTHENTICATION_FAILED",
                        "Authentication failed", getSafePath(request)));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponse> handleAccessDeniedException(
            AccessDeniedException ex, HttpServletRequest request) {
        log.warn("Access denied for path {}: {}", request.getRequestURI(), ex.getMessage());
        return ResponseEntity
                .status(HttpStatus.FORBIDDEN)
                .body(ErrorResponse.of(HttpStatus.FORBIDDEN, "ACCESS_DENIED",
                        "Access denied", getSafePath(request)));
    }

    @ExceptionHandler(InvoiceNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleInvoiceNotFoundException(
            InvoiceNotFoundException ex, HttpServletRequest request
    ) {
        log.warn("InvoiceNotFoundException : {} ", ex.getMessage());
        ErrorResponse errorResponse = ErrorResponse.of(
                HttpStatus.NOT_FOUND, "NOT_FOUND",
                "Data not found", getSafePath(request));
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(errorResponse);
    }

    /**
     * Handles email rate limit exceeded exceptions.
     */
    @ExceptionHandler(RateLimitExceededException.class)
    public ResponseEntity<ErrorResponse> handleRateLimitExceededException(
            RateLimitExceededException ex, HttpServletRequest request) {
        log.warn("Rate limit exceeded for path {}: {}", request.getRequestURI(), ex.getMessage());
        ErrorResponse errorResponse = ErrorResponse.of(
                HttpStatus.TOO_MANY_REQUESTS,
                "RATE_LIMIT_EXCEEDED",
                HtmlUtils.htmlEscape(ex.getMessage()),
                getSafePath(request)
        );
        return ResponseEntity
                .status(HttpStatus.TOO_MANY_REQUESTS)
                .body(errorResponse);
    }

    /**
     * Handles email sending failures.
     */
    @ExceptionHandler(EmailException.class)
    public ResponseEntity<ErrorResponse> handleEmailException(
            EmailException ex, HttpServletRequest request) {
        log.error("Email sending failed for path {}: {}", request.getRequestURI(), ex.getMessage());
        ErrorResponse errorResponse = ErrorResponse.of(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "EMAIL_SEND_FAILED",
                "Failed to send email. Please try again later.",
                getSafePath(request)
        );
        return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(errorResponse);
    }

    /**
     * Handles RuntimeException (business logic errors).
     * Sanitizes the exception message before returning.
     */
    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<ErrorResponse> handleRuntimeException(
            RuntimeException ex, HttpServletRequest request) {
        String msg = ex.getMessage() != null ? ex.getMessage() : "An error occurred";
        String safeMsg = HtmlUtils.htmlEscape(msg);
        
        // Determine status code based on message content
        HttpStatus status = HttpStatus.BAD_REQUEST;
        String errorCode = "BUSINESS_ERROR";
        
        if (msg.toLowerCase().contains("not found")) {
            status = HttpStatus.NOT_FOUND;
            errorCode = "NOT_FOUND";
        } else if (msg.toLowerCase().contains("already exists") || 
                   msg.toLowerCase().contains("duplicate")) {
            status = HttpStatus.CONFLICT;
            errorCode = "DUPLICATE_ENTRY";
        } else if (msg.toLowerCase().contains("access denied") || 
                   msg.toLowerCase().contains("permission")) {
            status = HttpStatus.FORBIDDEN;
            errorCode = "ACCESS_DENIED";
        }
        
        log.warn("RuntimeException for path {}: {}", request.getRequestURI(), msg);
        return ResponseEntity
                .status(status)
                .body(ErrorResponse.of(status, errorCode, safeMsg, getSafePath(request)));
    }

    /**
     * Handles all other unexpected exceptions.
     * This should be the last handler to catch any unhandled exceptions.
     */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleUnexpected(Exception ex, HttpServletRequest request) {
        log.error("Unexpected error for path {}: {}", request.getRequestURI(), ex.getMessage(), ex);
        ErrorResponse response = ErrorResponse.of(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "INTERNAL_SERVER_ERROR",
                "Something went wrong",
                getSafePath(request)
        );
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
    }

}
