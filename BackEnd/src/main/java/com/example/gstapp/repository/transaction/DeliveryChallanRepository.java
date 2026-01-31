package com.example.gstapp.repository.transaction;

import com.example.gstapp.model.transaction.DeliveryChallan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface DeliveryChallanRepository extends JpaRepository<DeliveryChallan, Long> {
    List<DeliveryChallan> findByUserId(Long userId);

    Optional<DeliveryChallan> findTopByUserIdOrderByIdDesc(Long userId);

    List<DeliveryChallan> findAllByDateBetweenAndUserId(LocalDate dateAfter, LocalDate dateBefore, Long userId);
}

