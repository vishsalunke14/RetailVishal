package com.example.gstapp.controller.accounting;

import com.example.gstapp.dto.bank.BankDTO;
import com.example.gstapp.service.accounting.AccountingService;
import com.example.gstapp.service.authentication.SecurityService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/v1/accounting")
@RequiredArgsConstructor
public class AccountingController {

	    private final AccountingService accountingService;
	    private final SecurityService securityService;

	    /**
	     * GET /api/v1/accounting/balances
	     * Get total cash and cheque balances for a user
	     */
	    @GetMapping("/balances")
	    public Map<String, BigDecimal> getUserBalances() {
	        Long userId = securityService.getCurrentUserId();
	        log.info("Getting user balances for userId={}", userId);
	        return accountingService.getCashAndChequeTotals(userId);
	    }

	    /**
	     * GET /api/v1/accounting/balances/date-range?startDate=yyyy-MM-dd&endDate=yyyy-MM-dd
	     * Get cash and cheque totals for a user between dates
	     */
	    @GetMapping("/balances/date-range")
	    public Map<String, BigDecimal> getUserBalancesByDate(
	            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
	            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
	        Long userId = securityService.getCurrentUserId();
	        log.info("Getting user balances by date for userId={}, startDate={}, endDate={}", userId, startDate, endDate);
	        return accountingService.getCashAndChequeTotalsByDate(userId, startDate, endDate);
	    }

	    /**
	     * GET /api/v1/accounting/banks
	     * Get summaries of all banks with accounts and balances
	     */
	    @GetMapping("/banks")
	    public List<BankDTO> getBanks() {
	        log.info("Getting bank summaries");
	        return accountingService.getBankSummaries();
	    }


}
