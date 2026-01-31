package com.example.gstapp.repository.transaction;

import com.example.gstapp.model.transaction.PaymentIn;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentInRepository extends JpaRepository<PaymentIn, Long> {
    Optional<PaymentIn> findAllByCreatedAtAndUser_Id(LocalDateTime createdAt, Long userId);

    List<PaymentIn> findAllByPartyNameAndUser_Id(String partyName, Long userId);

    List<PaymentIn> findAllByPaymentDateBetweenAndUser_Id(LocalDate paymentDateAfter, LocalDate paymentDateBefore, Long userId);
}
