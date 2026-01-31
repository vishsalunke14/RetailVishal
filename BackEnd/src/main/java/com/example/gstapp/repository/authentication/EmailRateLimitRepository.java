package com.example.gstapp.repository.authentication;

import com.example.gstapp.model.authentication.EmailRateLimit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface EmailRateLimitRepository extends JpaRepository<EmailRateLimit, String> {
    Optional<EmailRateLimit> findByEmail(String email);
}


