package com.example.gstapp.repository.transaction;

import com.example.gstapp.model.transaction.DeliveryChallanItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DeliveryChallanItemRepository extends JpaRepository<DeliveryChallanItem, Long> {
}

