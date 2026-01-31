package com.example.gstapp.exception;

import org.springframework.http.HttpStatus;

/**
 * Captures outages or unexpected responses returned by downstream services
 * (mail/SMS/payment gateways, external APIs, etc.).
 * 
 * <p>Use this exception when an external service call fails or returns
 * an unexpected response.</p>
 * 
 * <p>Examples:</p>
 * <pre>
 * try {
 *     emailService.send(email);
 * } catch (MailException e) {
 *     throw new ExternalServiceException("Email Service", e.getMessage(), e);
 * }
 * </pre>
 * 
 * <p>HTTP Status: 502 BAD_GATEWAY - The server, while acting as a gateway
 * or proxy, received an invalid response from an upstream server.</p>
 */
public class ExternalServiceException extends AppException {

    private static final String CODE = "EXTERNAL_SERVICE_ERROR";

    /**
     * Creates an ExternalServiceException with service name and message.
     * 
     * @param serviceName Name of the external service (e.g., "Email Service", "Payment Gateway")
     * @param message Error message from the service
     */
    public ExternalServiceException(String serviceName, String message) {
        super(
                String.format("External service '%s' failed: %s", serviceName, message),
                HttpStatus.BAD_GATEWAY,
                CODE
        );
    }

    /**
     * Creates an ExternalServiceException with service name, message, and cause.
     * 
     * @param serviceName Name of the external service
     * @param message Error message from the service
     * @param cause The cause of this exception
     */
    public ExternalServiceException(String serviceName, String message, Throwable cause) {
        super(
                String.format("External service '%s' failed: %s", serviceName, message),
                cause,
                HttpStatus.BAD_GATEWAY,
                CODE
        );
    }
}
