package com.example.wallet_service.Repository;

import com.example.wallet_service.model.Wallet;
import jakarta.persistence.LockModeType;
import org.antlr.v4.runtime.misc.MultiMap;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface WalletRepository extends JpaRepository<Wallet, Long> {

    Optional<Wallet> findByUserId(Long userId);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Wallet> findTopByUserIdOrderByCreatedAtDesc(Long userId);

    @Query("SELECT w FROM Wallet w WHERE w.userId = :userId ORDER BY w.createdAt DESC LIMIT 1")
    Optional<Wallet> findLatestByUserId(@Param("userId") Long userId);


}
