package com.example.gstapp.repository.transaction;

import com.example.gstapp.model.transaction.SaleOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SaleOrderRepository extends JpaRepository<SaleOrder, Long> {
    List<SaleOrder> findByUserId(Long userId);
    Optional<SaleOrder> findByRefNo(String refNo);
    Optional<SaleOrder> findTopByUserIdOrderByIdDesc(Long userId);
    List<SaleOrder> findByQuotationId(Long quotationId);
}

