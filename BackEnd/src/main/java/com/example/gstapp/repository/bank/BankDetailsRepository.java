package com.example.gstapp.repository.bank;

import java.util.List;
import com.example.gstapp.model.bank.BankDetails;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BankDetailsRepository extends JpaRepository<BankDetails, Long> {
	    List<BankDetails> findByBankId(Long bankId);

}
