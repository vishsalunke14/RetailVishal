package com.example.gstapp.repository.wallet;

import com.example.gstapp.model.wallet.BussinessWallet;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BusinessWalletRepository extends JpaRepository<BussinessWallet, Long> {
    Optional<BussinessWallet> findByUserId(Long userId);
    
    // Method to find all wallets for a user (handles duplicates)
    List<BussinessWallet> findAllByUserId(Long userId);
}

