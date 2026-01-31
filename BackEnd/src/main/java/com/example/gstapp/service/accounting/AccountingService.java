package com.example.gstapp.service.accounting;

import com.example.gstapp.dto.bank.BankDTO;
import com.example.gstapp.dto.bank.BankDetailsDTO;
import com.example.gstapp.model.bank.Bank;
import com.example.gstapp.model.bank.BankDetails;
import com.example.gstapp.model.expense.Expense;
import com.example.gstapp.repository.bank.BankDetailsRepository;
import com.example.gstapp.repository.bank.BankRepository;
import com.example.gstapp.repository.expense.ExpenseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AccountingService {

    private final ExpenseRepository expenseRepository;
    private final BankRepository bankRepository;
    private final BankDetailsRepository bankDetailRepository;

    // ------------------- Cash & Cheque Totals -------------------
    public Map<String, BigDecimal> getCashAndChequeTotals(Long userId) {
        List<Expense> expenses = expenseRepository.findByUserId(userId);

        BigDecimal totalCash = BigDecimal.ZERO;
        BigDecimal totalCheque = BigDecimal.ZERO;

        for (Expense e : expenses) {
            if (e.getCash() != null) totalCash = totalCash.add(e.getCash());
            if (e.getCheque() != null) totalCheque = totalCheque.add(e.getCheque());
        }

        Map<String, BigDecimal> result = new HashMap<>();
        result.put("totalCash", totalCash);
        result.put("totalCheque", totalCheque);

        return result;
    }

    public Map<String, BigDecimal> getCashAndChequeTotalsByDate(Long userId, LocalDate startDate, LocalDate endDate) {
        List<Expense> expenses = expenseRepository.findByUserIdAndExpenseDateBetween(userId, startDate, endDate);

        BigDecimal totalCash = BigDecimal.ZERO;
        BigDecimal totalCheque = BigDecimal.ZERO;

        for (Expense e : expenses) {
            if (e.getCash() != null) totalCash = totalCash.add(e.getCash());
            if (e.getCheque() != null) totalCheque = totalCheque.add(e.getCheque());
        }

        Map<String, BigDecimal> result = new HashMap<>();
        result.put("totalCash", totalCash);
        result.put("totalCheque", totalCheque);

        return result;
    }

    // ------------------- Bank Summaries with DTO -------------------
    public List<BankDTO> getBankSummaries() {
        List<Bank> banks = bankRepository.findAll();
        List<BankDTO> bankDTOList = new ArrayList<>();

        for (Bank bank : banks) {
            BankDTO bankDTO = new BankDTO();
            bankDTO.setId(bank.getId());
            bankDTO.setBankName(bank.getBankName());
            bankDTO.setOpeningBalance(bank.getOpeningBalance());
            bankDTO.setOpeningDate(bank.getOpeningDate());

            // Fetch bank details
            List<BankDetails> details = bankDetailRepository.findByBankId(bank.getId());
            List<BankDetailsDTO> detailDTOs = new ArrayList<>();
            for (BankDetails d : details) {
                BankDetailsDTO detailDTO = new BankDetailsDTO();
                detailDTO.setId(d.getId());
                detailDTO.setBankId(d.getBank().getId());
                detailDTO.setAccountNo(d.getAccountNo());
                detailDTO.setAccountHolder(d.getAccountHolder());
                detailDTO.setIfscCode(d.getIfscCode());
                detailDTO.setBranchName(d.getBranchName());
                detailDTO.setQrCode(d.getQrCode());
                detailDTOs.add(detailDTO);
            }

            // Optional: attach bank details to bankDTO via a new field or return separately in controller
            // e.g., bankDTO.setAccounts(detailDTOs); 
            // If your frontend expects accounts inside bankDTO, you can add List<BankDetailDTO> accounts in BankDTO

            bankDTOList.add(bankDTO);
        }

        return bankDTOList;
    }
}
