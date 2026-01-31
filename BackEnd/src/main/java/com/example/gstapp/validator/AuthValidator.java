package com.example.gstapp.validator;

import com.example.gstapp.dto.authentication.RegisterRequestDTO;
import com.example.gstapp.exception.BusinessRuleException;
import com.example.gstapp.exception.ValidationException;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.authentication.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.regex.Pattern;

import static com.example.gstapp.util.constants.ExceptionMessageConstants.*;

@Component
@RequiredArgsConstructor
public class AuthValidator {

    private final UserRepository userRepository;

    // Regex patterns for validation
    private static final String EMAIL_REGEX = "^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$";
    private static final String SPECIAL_CHARS = ".*[!@#$%^&*()].*";
    private static final String DIGITS = ".*[0-9].*";
    private static final String UPPERCASE = ".*[A-Z].*";

    /**
     * Validates business rules that DTO annotations cannot catch.
     * 1. Database Uniqueness (Username/Email collision)
     * 2. Complex Password Complexity
     */
    public void validateRegisterRequest(RegisterRequestDTO request) {

        if (request == null) throw new ValidationException(NULL_REGISTER_REQUEST);

        // 2. Check Database Uniqueness
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new BusinessRuleException(USERNAME_TAKEN);
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BusinessRuleException(EMAIL_TAKEN);
        }

        // 3. Check Password Complexity
        validatePasswordComplexity(request.getPassword());
    }

    /**
     * Validates specific update fields (specifically Email collisions).
     */
    public void validateUserUpdates(User currentUser, Map<String, String> updates) {
        if (updates.containsKey("email")) {
            String newEmail = updates.get("email");
            if (newEmail != null && !newEmail.trim().isEmpty()) {
                validateEmailFormat(newEmail);

                // Check if email exists AND belongs to a DIFFERENT user
                userRepository.findByEmail(newEmail)
                        .ifPresent(existingUser -> {
                            if (!existingUser.getId().equals(currentUser.getId())) {
                                throw new BusinessRuleException(EMAIL_TAKEN);
                            }
                        });
            }
        }
    }

    // --- Helper Methods ---

    private void validatePasswordComplexity(String password) {
        if (password.length() < 8){
            throw new ValidationException(PASSWORD_TOO_SHORT);
        }
        if (!password.matches(SPECIAL_CHARS)) {
            throw new ValidationException(PASSWORD_MISSING_SPECIAL);
        }
        if (!password.matches(DIGITS)) {
            throw new ValidationException(PASSWORD_MISSING_DIGIT);
        }
        if (!password.matches(UPPERCASE)) {
            throw new ValidationException(PASSWORD_MISSING_UPPERCASE);
        }
    }

    private void validateEmailFormat(String email) {
        if (email == null || !Pattern.matches(EMAIL_REGEX, email)) {
            throw new ValidationException(INVALID_EMAIL_FORMAT);
        }
    }

}
