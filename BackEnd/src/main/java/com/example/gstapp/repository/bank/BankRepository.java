package com.example.gstapp.repository.bank;

import com.example.gstapp.model.bank.Bank;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface BankRepository extends JpaRepository<Bank, Long> {
	    // Optional: custom queries if needed later


}
