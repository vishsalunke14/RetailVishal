package com.example.gstapp.repository.transaction;

import com.example.gstapp.model.transaction.SaleReturn;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface SaleReturnRepository extends JpaRepository<SaleReturn, Long> {
    List<SaleReturn> findByUserId(Long userId);
    Optional<SaleReturn> findByRefNo(String refNo);
    Optional<SaleReturn> findTopByUserIdOrderByIdDesc(Long userId);
    List<SaleReturn> findBySaleInvoiceId(Long saleInvoiceId);
    List<SaleReturn> findByUserIdAndSaleInvoiceId(Long userId, Long saleInvoiceId);

    List<SaleReturn> findAllByDateBetweenAndUserId(LocalDate dateAfter, LocalDate dateBefore, Long userId);
}

