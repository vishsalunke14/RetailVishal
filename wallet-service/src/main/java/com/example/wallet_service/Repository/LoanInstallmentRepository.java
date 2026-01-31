package com.example.wallet_service.Repository;

import com.example.wallet_service.enums.InstallmentStatus;
import com.example.wallet_service.model.LoanInstallment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface LoanInstallmentRepository extends JpaRepository<LoanInstallment, Long> {

    List<LoanInstallment> findByLoanId(Long loanId);

    List<LoanInstallment> findByStatusAndDueDateLessThanEqual(
            InstallmentStatus status, LocalDate date);

    List<LoanInstallment> findByLoanIdAndStatus(Long loanId, InstallmentStatus status);

    @Query("SELECT i FROM LoanInstallment i " +
            "JOIN i.loan l " +
            "WHERE l.userId = :userId " +
            "AND i.status IN ('PENDING', 'OVERDUE') " +
            "AND i.dueDate <= :dueDate " +
            "ORDER BY i.dueDate ASC")
    List<LoanInstallment> findPendingOrOverdueByUserIdAndDueDate(
            @Param("userId") Long userId,
            @Param("dueDate") LocalDate dueDate);
}