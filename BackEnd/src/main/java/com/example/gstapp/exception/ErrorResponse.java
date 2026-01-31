package com.example.gstapp.exception;

import org.springframework.http.HttpStatus;

import java.time.Instant;
import java.util.Map;

/**
 * Standard error payload returned by the API.
 * Provides consistent error response structure across all endpoints.
 * 
 * @param timestamp When the error occurred
 * @param status HTTP status code
 * @param code Machine-readable error code
 * @param message Human-readable error message
 * @param details Additional error details (field-level validation errors, etc.)
 * @param path Request path that caused the error (optional)
 */
public record ErrorResponse(
        Instant timestamp,
        int status,
        String code,
        String message,
        Map<String, String> details,
        String path
) {

    /**
     * Creates an ErrorResponse without details or path.
     */
    public static ErrorResponse of(HttpStatus status, String code, String message) {
        return new ErrorResponse(
                Instant.now(),
                status.value(),
                code,
                message,
                Map.of(),
                null
        );
    }

    /**
     * Creates an ErrorResponse with details but without path.
     */
    public static ErrorResponse of(HttpStatus status, String code, String message, Map<String, String> details) {
        Map<String, String> safeDetails =
                (details == null || details.isEmpty()) ? Map.of() : Map.copyOf(details);
        return new ErrorResponse(
                Instant.now(),
                status.value(),
                code,
                message,
                safeDetails,
                null
        );
    }

    /**
     * Creates an ErrorResponse with details and path.
     */
    public static ErrorResponse of(HttpStatus status, String code, String message, Map<String, String> details, String path) {
        Map<String, String> safeDetails =
                (details == null || details.isEmpty()) ? Map.of() : Map.copyOf(details);
        return new ErrorResponse(
                Instant.now(),
                status.value(),
                code,
                message,
                safeDetails,
                path
        );
    }

    /**
     * Creates an ErrorResponse with path but without details.
     */
    public static ErrorResponse of(HttpStatus status, String code, String message, String path) {
        return new ErrorResponse(
                Instant.now(),
                status.value(),
                code,
                message,
                Map.of(),
                path
        );
    }
}
