package com.example.gstapp.repository.invoice;

import com.example.gstapp.model.invoice.Invoice;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface InvoiceRepository extends JpaRepository<Invoice, Long> {

        Optional<Invoice> findByIdAndUser_Id(Long id, Long userId);

        Page<Invoice> findByUser_Id(Long userId, Pageable pageable);

        Page<Invoice> findByUserIdAndCustomer_Id(Long userId, Long customerId, Pageable pageable);

        List<Invoice> findByCustomer_Id(Long customerId);

        Optional<Invoice> findTopByOrderByIdDesc();

        boolean existsByInvoiceNumber(String invoiceNumber);

        List<Invoice> findByInvoiceNumber(String invoiceNumber);

        @Query("SELECT COALESCE(SUM(i.totalAmount), 0) FROM Invoice i WHERE i.user.id = :userId")
        BigDecimal sumTotalAmountByUserId(@Param("userId") Long userId);

        @Query("""
                            SELECT i FROM Invoice i
                            LEFT JOIN FETCH i.items it
                            LEFT JOIN FETCH it.item
                            WHERE i.user.id = :userId
                            AND (:startDate IS NULL OR i.date >= :startDate)
                            AND (:endDate IS NULL OR i.date <= :endDate)
                        """)
        java.util.Set<Invoice> findByUserIdAndDateRangeSet(
                        @Param("userId") Long userId,
                        @Param("startDate") LocalDate startDate,
                        @Param("endDate") LocalDate endDate);

        @Query("""
                            SELECT i FROM Invoice i
                            WHERE i.user.id = :userId
                            AND i.date >= :startDate
                            AND i.date <= :endDate
                        """)
        List<Invoice> findByUserIdAndDateRange(
                        @Param("userId") Long userId,
                        @Param("startDate") LocalDate startDate,
                        @Param("endDate") LocalDate endDate);

        @Query("SELECT i FROM Invoice i WHERE i.date BETWEEN :startDate AND :endDate")
        List<Invoice> findByDateBetween(
                        @Param("startDate") LocalDate startDate,
                        @Param("endDate") LocalDate endDate);

        @Query("SELECT i FROM Invoice i WHERE i.date BETWEEN :startDate AND :endDate AND i.customer.name = :customerName")
        List<Invoice> findByDateBetweenAndCustomerName(
                        @Param("startDate") LocalDate startDate,
                        @Param("endDate") LocalDate endDate,
                        @Param("customerName") String customerName);

        @Query("SELECT i FROM Invoice i WHERE i.date BETWEEN :startDate AND :endDate AND i.status = :status")
        List<Invoice> findByDateBetweenAndStatus(
                        @Param("startDate") LocalDate startDate,
                        @Param("endDate") LocalDate endDate,
                        @Param("status") String status);

        @Query("""
                            SELECT i FROM Invoice i
                            LEFT JOIN FETCH i.items it
                            LEFT JOIN FETCH it.item
                            LEFT JOIN FETCH i.customer
                            WHERE i.id = :id
                        """)
        Optional<Invoice> findByIdWithDetails(@Param("id") Long id);

        List<Invoice> findAllByDateBetweenAndUser_Id(LocalDate startDate, LocalDate endDate, Long userId);

        List<Invoice> findAllByUser_Id(Long userId);

        // Find invoices by date range, customer and status
        @Query("SELECT i FROM Invoice i WHERE i.date BETWEEN :startDate AND :endDate " +
                        "AND i.customer.name = :customerName AND i.status = :status")
        List<Invoice> findByDateBetweenAndCustomerNameAndStatus(
                        @Param("startDate") LocalDate startDate,
                        @Param("endDate") LocalDate endDate,
                        @Param("customerName") String customerName,
                        @Param("status") String status);

        // User-specific query methods for filtering reports by user
        @Query("SELECT i FROM Invoice i WHERE i.user.id = :userId AND i.date BETWEEN :startDate AND :endDate AND i.status = :status")
        List<Invoice> findByDateBetweenAndStatusAndUser_Id(
                        @Param("startDate") LocalDate startDate,
                        @Param("endDate") LocalDate endDate,
                        @Param("status") String status,
                        @Param("userId") Long userId);

        @Query("SELECT i FROM Invoice i WHERE i.user.id = :userId AND i.date BETWEEN :startDate AND :endDate AND i.customer.name = :customerName")
        List<Invoice> findByDateBetweenAndCustomerNameAndUser_Id(
                        @Param("startDate") LocalDate startDate,
                        @Param("endDate") LocalDate endDate,
                        @Param("customerName") String customerName,
                        @Param("userId") Long userId);

        @Query("SELECT i FROM Invoice i WHERE i.user.id = :userId AND i.date BETWEEN :startDate AND :endDate " +
                        "AND i.customer.name = :customerName AND i.status = :status")
        List<Invoice> findByDateBetweenAndCustomerNameAndStatusAndUser_Id(
                        @Param("startDate") LocalDate startDate,
                        @Param("endDate") LocalDate endDate,
                        @Param("customerName") String customerName,
                        @Param("status") String status,
                        @Param("userId") Long userId);
}
