package com.example.gstapp.service.authentication;

import com.example.gstapp.exception.ResourceNotFoundException;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.authentication.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

/**
 * Service for security-related operations, particularly extracting
 * authenticated user information from JWT token.
 * 
 * <p>This service provides a centralized way to get the current authenticated
 * user and their ID from the Spring Security context, eliminating the need
 * to pass userId as a request parameter.</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SecurityService {

    private final UserRepository userRepository;

    /**
     * Gets the currently authenticated user from Spring Security context.
     * 
     * @return Authenticated User entity
     * @throws UsernameNotFoundException if user is not authenticated or not found
     */
    public User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        
        if (authentication == null || !authentication.isAuthenticated()) {
            log.error("No authenticated user found in security context");
            throw new UsernameNotFoundException("User is not authenticated");
        }

        String username = authentication.getName();
        log.debug("Extracting user from security context: username={}", username);

        return userRepository.findByUsername(username)
                .orElseThrow(() -> {
                    log.error("User not found in database: username={}", username);
                    return new UsernameNotFoundException("User not found: " + username);
                });
    }

    /**
     * Gets the ID of the currently authenticated user.
     * 
     * @return User ID
     * @throws UsernameNotFoundException if user is not authenticated or not found
     */
    public Long getCurrentUserId() {
        User user = getCurrentUser();
        log.debug("Current user ID: {}", user.getId());
        return user.getId();
    }

    /**
     * Gets the username of the currently authenticated user.
     * 
     * @return Username
     * @throws UsernameNotFoundException if user is not authenticated
     */
    public String getCurrentUsername() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new UsernameNotFoundException("User is not authenticated");
        }

        return authentication.getName();
    }

    /**
     * Verifies that the current user has the specified ID.
     * Used for authorization checks.
     * 
     * @param userId User ID to verify
     * @throws ResourceNotFoundException if user ID doesn't match
     */
    public void verifyUserAccess(Long userId) {
        Long currentUserId = getCurrentUserId();
        if (!currentUserId.equals(userId)) {
            log.warn("User {} attempted to access resource for user {}", currentUserId, userId);
            throw new ResourceNotFoundException("Access denied: You can only access your own resources");
        }
    }
}

