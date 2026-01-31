package com.example.gstapp.exception;

import org.springframework.http.HttpStatus;

/**
 * Represents violations of business invariants that callers can fix.
 * 
 * <p>Use this exception when a business rule is violated. The caller should
 * be able to fix the issue by changing their request.</p>
 * 
 * <p>Examples:</p>
 * <pre>
 * if (wallet.getBalance().compareTo(amount) < 0) {
 *     throw new BusinessRuleException("Insufficient balance");
 * }
 * if (invoice.getStatus() == InvoiceStatus. PAID) {
 *     throw new BusinessRuleException("Cannot modify a paid invoice");
 * }
 * </pre>
 * 
 * <p>HTTP Status: 422 UNPROCESSABLE_ENTITY - The request is well-formed
 * but semantically incorrect.</p>
 */
public class BusinessRuleException extends AppException {

    private static final String CODE = "BUSINESS_RULE_VIOLATION";

    /**
     * Creates a BusinessRuleException with a message.
     * 
     * @param message Business rule violation message
     */
    public BusinessRuleException(String message) {
        super(message, HttpStatus.UNPROCESSABLE_ENTITY, CODE);
    }

    /**
     * Creates a BusinessRuleException with a message and cause.
     * 
     * @param message Business rule violation message
     * @param cause The cause of this exception
     */
    public BusinessRuleException(String message, Throwable cause) {
        super(message, cause, HttpStatus.UNPROCESSABLE_ENTITY, CODE);
    }
}
