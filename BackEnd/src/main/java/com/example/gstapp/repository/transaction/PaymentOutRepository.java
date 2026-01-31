package com.example.gstapp.repository.transaction;

import com.example.gstapp.model.transaction.PaymentOut;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface PaymentOutRepository extends JpaRepository<PaymentOut, Long> {

    List<PaymentOut> findAllByPartyNameAndUser_Id(String partyName, Long userId);

    List<PaymentOut> findAllByPartyNameAndUser_IdAndPaymentDateBetween(String partyName, Long userId, LocalDate paymentDateAfter, LocalDate paymentDateBefore);

    List<PaymentOut> findAllByPaymentDateBetweenAndUser_Id(LocalDate paymentDateAfter, LocalDate paymentDateBefore, Long userId);
}
