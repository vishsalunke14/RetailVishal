package com.example.gstapp.repository.wallet;

import com.example.gstapp.model.wallet.AutoPay;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AutoPayRepository extends JpaRepository<AutoPay, Long> {
    Optional<AutoPay> findByUserId(Long userId);
    Optional<AutoPay> findByUserIdAndIsActiveTrue(Long userId);
}

