// src/main/java/com/example/gstapp/repository/authentication/UserRepository.java
package com.example.gstapp.repository.authentication;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.example.gstapp.model.authentication.User;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

        // Find user by username
    @Cacheable(value = "users", key = "#username")
    Optional<User> findByUsername(String username);

    // Check if username exists
    boolean existsByUsername(String username);

    // Check if email exists
    boolean existsByEmail(String email);

    // Find user by email
    Optional<User> findByEmail(String email);

    List<User> findAllByIsVerifiedAndCreatedAtBefore(boolean isVerified, LocalDateTime createdAtBefore);
}
