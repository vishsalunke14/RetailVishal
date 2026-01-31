// PurchaseRepository.java
package com.example.gstapp.repository.transaction;

import com.example.gstapp.model.purchase.Purchase;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface PurchaseRepository extends JpaRepository<Purchase, Long> {

    @Query("SELECT DISTINCT p FROM Purchase p LEFT JOIN FETCH p.customer LEFT JOIN FETCH p.items WHERE p.user.id = :userId AND p.purchaseDate BETWEEN :startDate AND :endDate")
    List<Purchase> findByUserIdAndPurchaseDateBetween(@Param("userId") Long userId, @Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT p FROM Purchase p LEFT JOIN FETCH p.customer LEFT JOIN FETCH p.items WHERE p.billNo = :billNo AND p.user.id = :userId")
    Optional<Purchase> findByBillNoAndUserId(@Param("billNo") String billNo, @Param("userId") Long userId);

    List<Purchase> findByUserId(Long userId);

    boolean existsByBillNoAndUserId(String billNo, Long userId);

    @Query("SELECT p FROM Purchase p " +
            "LEFT JOIN FETCH p.customer " +
            "LEFT JOIN FETCH p.items " +
            "WHERE p.id = :id")
    Optional<Purchase> findByIdWithRelations(@Param("id") Long id);

    @Query("SELECT p FROM Purchase p " +
            "LEFT JOIN FETCH p.customer " +
            "LEFT JOIN FETCH p.items " +
            "WHERE p.user.id = :userId")
    List<Purchase> findByUserIdWithRelations(@Param("userId") Long userId);

    List<Purchase> findAllByPurchaseDateBetweenAndUser_Id(LocalDate purchaseDateAfter, LocalDate purchaseDateBefore, Long userId);

}
