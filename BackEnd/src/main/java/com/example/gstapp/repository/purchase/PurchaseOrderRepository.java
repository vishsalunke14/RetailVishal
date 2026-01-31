package com.example.gstapp.repository.purchase;

import com.example.gstapp.model.purchase.PurchaseOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {
	    List<PurchaseOrder> findByUserId(Long userId);
	    List<PurchaseOrder> findBySupplierIdAndUserId(Long supplierId, Long userId);
	    java.util.Optional<PurchaseOrder> findByIdAndUserId(Long id, Long userId);
	}


