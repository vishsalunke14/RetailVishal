package com.example.gstapp.exception;

import org.springframework.http.HttpStatus;

/**
 * Used for custom validation failures that do not rely on Bean Validation annotations.
 * 
 * <p>Use this exception for business logic validation that cannot be expressed
 * using standard validation annotations like @NotNull, @Email, etc.</p>
 * 
 * <p>For Bean Validation errors, use @Valid annotation and let Spring handle
 * MethodArgumentNotValidException automatically.</p>
 * 
 * <p>Examples:</p>
 * <pre>
 * if (startDate.isAfter(endDate)) {
 *     throw new ValidationException("Start date must be before end date");
 * }
 * if (amount.compareTo(BigDecimal.ZERO) <= 0) {
 *     throw new ValidationException("Amount must be greater than zero");
 * }
 * </pre>
 */
public class ValidationException extends AppException {

    private static final String CODE = "VALIDATION_ERROR";

    /**
     * Creates a ValidationException with a message.
     * 
     * @param message Validation error message
     */
    public ValidationException(String message) {
        super(message, HttpStatus.BAD_REQUEST, CODE);
    }

    /**
     * Creates a ValidationException with a message and cause.
     * 
     * @param message Validation error message
     * @param cause The cause of this exception
     */
    public ValidationException(String message, Throwable cause) {
        super(message, cause, HttpStatus.BAD_REQUEST, CODE);
    }
}
