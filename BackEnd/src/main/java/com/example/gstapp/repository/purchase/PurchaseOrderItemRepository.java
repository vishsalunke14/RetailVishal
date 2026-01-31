package com.example.gstapp.repository.purchase;

import com.example.gstapp.model.purchase.PurchaseOrderItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface PurchaseOrderItemRepository extends JpaRepository<PurchaseOrderItem, Long> {
    
    /**
     * Find all purchase order items for a user within date range
     * Uses native query with proper null handling for PostgreSQL
     */
    @Query(value = "SELECT poi.* FROM purchase_order_items poi " +
           "JOIN purchase_orders po ON po.id = poi.purchase_order_id " +
           "WHERE po.user_id = :userId " +
           "AND po.due_date >= COALESCE(:startDate, '1900-01-01'::date) " +
           "AND po.due_date <= COALESCE(:endDate, '9999-12-31'::date)", 
           nativeQuery = true)
    List<PurchaseOrderItem> findByUserIdAndDateRange(@Param("userId") Long userId,
                                                      @Param("startDate") LocalDate startDate,
                                                      @Param("endDate") LocalDate endDate);
}


