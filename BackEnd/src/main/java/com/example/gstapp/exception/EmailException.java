package com.example.gstapp.exception;

/**
 * Custom exception for email-related errors
 */
public class EmailException extends RuntimeException {
    public EmailException(String message) {
        super(message);
    }

    public EmailException(String message, Throwable cause) {
        super(message, cause);
    }
}


