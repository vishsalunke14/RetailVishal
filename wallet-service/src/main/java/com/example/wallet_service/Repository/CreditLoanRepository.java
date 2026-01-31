package com.example.wallet_service.Repository;

import com.example.wallet_service.model.CreditLoan;
import com.example.wallet_service.enums.LoanStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CreditLoanRepository extends JpaRepository<CreditLoan, Long> {

    List<CreditLoan> findByUserId(Long userId);

    // Find active loans for user (PENDING, APPROVED, ONGOING)
    @Query("SELECT l FROM CreditLoan l WHERE l.userId = :userId AND l.status IN ('PENDING', 'APPROVED', 'ONHOLD')")
    Optional<CreditLoan> findActiveLoanByUserId(Long userId);

    List<CreditLoan> findByStatus(LoanStatus status);

    List<CreditLoan> findAllByOrderByRequestedAtDesc();

    List<CreditLoan> findByUserIdAndStatus(Long userId, LoanStatus status);

    Optional<CreditLoan> findByIdAndUserId(Long id, Long userId);
}
