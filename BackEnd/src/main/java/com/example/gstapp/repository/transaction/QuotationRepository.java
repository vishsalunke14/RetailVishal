package com.example.gstapp.repository.transaction;

import com.example.gstapp.model.transaction.Quotation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface QuotationRepository extends JpaRepository<Quotation, Long> {
    List<Quotation> findByUserId(Long userId);
    Optional<Quotation> findByRefNo(String refNo);
    Optional<Quotation> findTopByUserIdOrderByIdDesc(Long userId);
}

