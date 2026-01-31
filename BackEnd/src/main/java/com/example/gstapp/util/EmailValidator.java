package com.example.gstapp.util;

import org.springframework.stereotype.Component;
import java.util.regex.Pattern;

/**
 * Email validation utility
 * Validates email format using RFC 5322 compliant regex pattern
 */
@Component
public class EmailValidator {

    private static final String EMAIL_PATTERN = 
        "^[a-zA-Z0-9_+&*-]+(?:\\.[a-zA-Z0-9_+&*-]+)*@" +
        "(?:[a-zA-Z0-9-]+\\.)+[a-zA-Z]{2,7}$";
    
    private static final Pattern pattern = Pattern.compile(EMAIL_PATTERN);
    
    /**
     * Validates email format
     * @param email Email address to validate
     * @return true if email is valid, false otherwise
     */
    public boolean isValid(String email) {
        if (email == null || email.trim().isEmpty()) {
            return false;
        }
        return pattern.matcher(email.trim()).matches();
    }
    
    /**
     * Validates email and throws exception if invalid
     * @param email Email address to validate
     * @throws IllegalArgumentException if email is invalid
     */
    public void validateOrThrow(String email) {
        if (!isValid(email)) {
            throw new IllegalArgumentException("Invalid email format: " + email);
        }
    }
}


