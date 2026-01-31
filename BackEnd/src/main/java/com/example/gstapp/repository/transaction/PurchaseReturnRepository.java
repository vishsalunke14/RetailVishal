package com.example.gstapp.repository.transaction;

import com.example.gstapp.model.transaction.PurchaseReturn;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface PurchaseReturnRepository extends JpaRepository<PurchaseReturn, Long> {
    List<PurchaseReturn> findByUserId(Long userId);
    Optional<PurchaseReturn> findByRefNo(String refNo);
    Optional<PurchaseReturn> findTopByUserIdOrderByIdDesc(Long userId);
    List<PurchaseReturn> findByPurchaseInvoiceId(Long purchaseInvoiceId);
    List<PurchaseReturn> findByUserIdAndPurchaseInvoiceId(Long userId, Long purchaseInvoiceId);

    List<PurchaseReturn> findAllByDateBetweenAndUserId(LocalDate dateAfter, LocalDate dateBefore, Long userId);
}
