package com.example.gstapp.repository.customer;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import com.example.gstapp.model.authentication.User;
import org.springframework.data.jpa.repository.JpaRepository;

import com.example.gstapp.model.customer.Supplier;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SupplierRepository extends JpaRepository<Supplier, Long>{

	List<Supplier> findByUserId(Long userId);
    Optional<Supplier> findByIdAndUserId(Long id, Long userId);
    Optional<Supplier> findByPhoneAndUserId(String phone, Long userId);
    Optional<Supplier> findByEmailAndUser_Id(String email, Long userId);
	boolean existsByEmail(String email);
	boolean existsByPhone(String phone);

    Optional<Supplier> findByNameAndUser(String name, User user);
    @Query(value = """
        SELECT 
            s.id as supplierId,
            s.name as supplierName,
            s.email as email,
            s.phone as phone,
            s.gstin as gstin,
            COALESCE(s.opening_balance, 0) as openingBalance,
            COALESCE(SUM(p.total_amount), 0) as totalPurchases,
            COALESCE(SUM(si.amount), 0) as totalSales,
            COALESCE(SUM(po.total_amount), 0) as totalPayments,
            COALESCE(SUM(pi.received_amount), 0) as totalReceipts
        FROM suppliers s
        LEFT JOIN purchases p ON p.customer_id = s.id 
            AND p.created_at BETWEEN :startDate AND :endDate
        LEFT JOIN sale_invoices si ON si.customer_name = s.name 
            AND si.user_id = :userId
            AND si.created_at BETWEEN :startDate AND :endDate
        LEFT JOIN payments_out po ON po.supplier_id = s.id 
            AND po.payment_date BETWEEN :startDate AND :endDate
        LEFT JOIN payments_in pi ON pi.supplier_id = s.id 
            AND pi.payment_date BETWEEN :startDate AND :endDate
        WHERE s.user_id = :userId
        GROUP BY s.id, s.name, s.email, s.phone, s.gstin, s.opening_balance
        ORDER BY s.name
    """, nativeQuery = true)
    List<Map<String, Object>> findPartyWisePnL(
            @Param("userId") Long userId,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );

    // Native SQL query for a specific supplier
    @Query(value = """
        SELECT 
            s.id as supplierId,
            s.name as supplierName,
            s.email as email,
            s.phone as phone,
            s.gstin as gstin,
            COALESCE(s.opening_balance, 0) as openingBalance,
            COALESCE(SUM(p.total_amount), 0) as totalPurchases,
            COALESCE(SUM(si.amount), 0) as totalSales,
            COALESCE(SUM(po.total_amount), 0) as totalPayments,
            COALESCE(SUM(pi.received_amount), 0) as totalReceipts
        FROM suppliers s
        LEFT JOIN purchases p ON p.customer_id = s.id 
            AND p.created_at BETWEEN :startDate AND :endDate
        LEFT JOIN sale_invoices si ON si.customer_name = s.name 
            AND si.user_id = :userId
            AND si.created_at BETWEEN :startDate AND :endDate
        LEFT JOIN payments_out po ON po.supplier_id = s.id 
            AND po.payment_date BETWEEN :startDate AND :endDate
        LEFT JOIN payments_in pi ON pi.supplier_id = s.id 
            AND pi.payment_date BETWEEN :startDate AND :endDate
        WHERE s.id = :supplierId AND s.user_id = :userId
        GROUP BY s.id, s.name, s.email, s.phone, s.gstin, s.opening_balance
    """, nativeQuery = true)
    Map<String, Object> findPartyPnLById(
            @Param("supplierId") Long supplierId,
            @Param("userId") Long userId,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );

    boolean existsByPhoneAndUserId(String phoneNumber, Long id);

    @Query("SELECT s FROM Supplier s WHERE s.user.id = :userId AND " +
            "(s.phone LIKE %:query% OR s.name LIKE %:query%)")
    List<Supplier> findByPhoneContainingOrNameContainingAndUserId(
            @Param("query") String phoneQuery,
            @Param("query") String nameQuery,
            @Param("userId") Long userId);

    boolean existsByIdAndUser_Id(Long id, Long userId);
}
