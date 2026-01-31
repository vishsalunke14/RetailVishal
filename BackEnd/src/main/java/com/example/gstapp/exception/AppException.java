package com.example.gstapp.exception;

import org.springframework.http.HttpStatus;

/**
 * Base runtime exception for application-specific errors.
 * 
 * <p>All custom exceptions should extend this class to ensure consistent
 * error handling across the application. Subclasses should provide a
 * meaningful HTTP status and machine-readable error code.</p>
 * 
 * <p>Example usage:</p>
 * <pre>
 * throw new ResourceNotFoundException("User", userId);
 * throw new ValidationException("Email format is invalid");
 * throw new BusinessRuleException("Insufficient balance");
 * </pre>
 */
public abstract class AppException extends RuntimeException {

    private final HttpStatus status;
    private final String errorCode;

    /**
     * Creates a new AppException.
     * 
     * @param message Human-readable error message
     * @param status HTTP status code
     * @param errorCode Machine-readable error code (e.g., "RESOURCE_NOT_FOUND")
     */
    protected AppException(String message, HttpStatus status, String errorCode) {
        super(message);
        this.status = status;
        this.errorCode = errorCode;
    }

    /**
     * Creates a new AppException with a cause.
     * 
     * @param message Human-readable error message
     * @param cause The cause of this exception
     * @param status HTTP status code
     * @param errorCode Machine-readable error code
     */
    protected AppException(String message, Throwable cause, HttpStatus status, String errorCode) {
        super(message, cause);
        this.status = status;
        this.errorCode = errorCode;
    }

    /**
     * Returns the HTTP status code for this exception.
     */
    public HttpStatus getStatus() {
        return status;
    }

    /**
     * Returns the machine-readable error code.
     */
    public String getErrorCode() {
        return errorCode;
    }
}
