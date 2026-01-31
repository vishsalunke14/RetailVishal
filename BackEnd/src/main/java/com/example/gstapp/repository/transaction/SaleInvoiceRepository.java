package com.example.gstapp.repository.transaction;

import com.example.gstapp.model.transaction.SaleInvoice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface SaleInvoiceRepository extends JpaRepository<SaleInvoice, Long> {
    // User-based queries
    List<SaleInvoice> findByUserId(Long userId);
    Optional<SaleInvoice> findByRefNo(String refNo);
    Optional<SaleInvoice> findTopByUserIdOrderByIdDesc(Long userId);
    List<SaleInvoice> findByDeliveryChallanId(Long deliveryChallanId);
    List<SaleInvoice> findByUserIdAndStatus(Long userId, String status);
    
    // Date range queries
    @Query("SELECT s FROM SaleInvoice s WHERE s.date BETWEEN :startDate AND :endDate")
    List<SaleInvoice> fetchAllBetweenDates(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    List<SaleInvoice> findByDateBetween(LocalDate startDate, LocalDate endDate);

    // Find sales by date range and customer
    List<SaleInvoice> findByDateBetweenAndCustomerName(
            LocalDate startDate,
            LocalDate endDate,
            String customerName
    );

    // Find sales by date range and status (for transaction type filtering)
    List<SaleInvoice> findByDateBetweenAndStatus(
            LocalDate startDate,
            LocalDate endDate,
            String status
    );

    // Find sales by date range, customer and status
    List<SaleInvoice> findByDateBetweenAndCustomerNameAndStatus(
            LocalDate startDate,
            LocalDate endDate,
            String customerName,
            String status
    );

    // Get total sale amount for date range
    @Query("SELECT COALESCE(SUM(s.amount), 0) FROM SaleInvoice s " +
            "WHERE s.date BETWEEN :startDate AND :endDate")
    BigDecimal getTotalSaleAmount(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    // Get total balance due for date range
    @Query("SELECT COALESCE(SUM(s.balanceDue), 0) FROM SaleInvoice s " +
            "WHERE s.date BETWEEN :startDate AND :endDate")
    BigDecimal getTotalBalanceDue(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    // Get total sale amount for date range and customer
    @Query("SELECT COALESCE(SUM(s.amount), 0) FROM SaleInvoice s " +
            "WHERE s.date BETWEEN :startDate AND :endDate " +
            "AND s.customerName = :customerName")
    BigDecimal getTotalSaleAmountByCustomer(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("customerName") String customerName
    );

    // Get total balance due for date range and customer
    @Query("SELECT COALESCE(SUM(s.balanceDue), 0) FROM SaleInvoice s " +
            "WHERE s.date BETWEEN :startDate AND :endDate " +
            "AND s.customerName = :customerName")
    BigDecimal getTotalBalanceDueByCustomer(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("customerName") String customerName
    );

    // Find invoices by user, customer name (case-insensitive, trimmed), and optional date
    @Query("SELECT s FROM SaleInvoice s WHERE s.userId = :userId " +
           "AND LOWER(TRIM(s.customerName)) = LOWER(TRIM(:customerName)) " +
           "AND (:date IS NULL OR s.date = :date)")
    List<SaleInvoice> findByUserIdAndCustomerNameAndOptionalDate(
            @Param("userId") Long userId,
            @Param("customerName") String customerName,
            @Param("date") LocalDate date
    );
}

