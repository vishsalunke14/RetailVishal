package com.example.gstapp.repository.invoice;

import com.example.gstapp.model.invoice.InvoiceItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;


public interface InvoiceItemRepository extends JpaRepository<InvoiceItem, Long>{

    /**
     * Find all invoice items for a user within date range
     * Joins with Invoice to filter by user and date
     * Uses JPQL with JOIN FETCH to eagerly load Item relationship
     * Note: startDate and endDate should not be null (use default dates in service layer)
     */
    @Query("SELECT DISTINCT ii FROM InvoiceItem ii " +
           "JOIN FETCH ii.item " +
           "JOIN ii.invoice i " +
           "WHERE i.user.id = :userId " +
           "AND i.date >= :startDate " +
           "AND i.date <= :endDate")
    List<InvoiceItem> findByUserIdAndDateRange(@Param("userId") Long userId,
                                                @Param("startDate") LocalDate startDate,
                                                @Param("endDate") LocalDate endDate);

}
