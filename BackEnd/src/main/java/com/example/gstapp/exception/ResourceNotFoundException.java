package com.example.gstapp.exception;

import org.springframework.http.HttpStatus;

/**
 * Thrown when a requested resource does not exist in persistence.
 * 
 * <p>Use this exception when an entity cannot be found by its identifier.</p>
 * 
 * <p>Examples:</p>
 * <pre>
 * throw new ResourceNotFoundException("User", userId);
 * throw new ResourceNotFoundException("Invoice with number " + invoiceNumber + " not found");
 * </pre>
 */
public class ResourceNotFoundException extends AppException {

    private static final String CODE = "RESOURCE_NOT_FOUND";

    /**
     * Creates a ResourceNotFoundException with resource name and identifier.
     * 
     * @param resourceName Name of the resource (e.g., "User", "Invoice")
     * @param identifier The identifier that was not found
     */
    public ResourceNotFoundException(String resourceName, Object identifier) {
        super(
                String.format("%s not found with identifier '%s'", resourceName, identifier),
                HttpStatus.NOT_FOUND,
                CODE
        );
    }

    /**
     * Creates a ResourceNotFoundException with a custom message.
     * 
     * @param message Custom error message
     */
    public ResourceNotFoundException(String message) {
        super(message, HttpStatus.NOT_FOUND, CODE);
    }

    /**
     * Creates a ResourceNotFoundException with a custom message and cause.
     * 
     * @param message Custom error message
     * @param cause The cause of this exception
     */
    public ResourceNotFoundException(String message, Throwable cause) {
        super(message, cause, HttpStatus.NOT_FOUND, CODE);
    }
}
