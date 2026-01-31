package com.example.gstapp.repository.wallet;

import com.example.gstapp.model.wallet.CreditRequest;
import com.example.gstapp.model.enums.CreditRequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CreditRequestRepository extends JpaRepository<CreditRequest, Long> {
    Optional<CreditRequest> findByRequestNumber(String requestNumber);
    List<CreditRequest> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<CreditRequest> findByUserIdAndStatusOrderByCreatedAtDesc(Long userId, CreditRequestStatus status);
    Optional<CreditRequest> findByIdAndUserId(Long id, Long userId);
}

