package com.example.gstapp.exception;

/**
 * Exception thrown when email rate limit is exceeded
 */
public class RateLimitExceededException extends RuntimeException {
    public RateLimitExceededException(String message) {
        super(message);
    }
}


