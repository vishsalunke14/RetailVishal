package com.example.wallet_service.service;

import com.example.wallet_service.Repository.LoanInstallmentRepository;
import com.example.wallet_service.Repository.WalletRepository;
import com.example.wallet_service.dto.CommissionDeductionResponse;
import com.example.wallet_service.dto.LoanEmiDeductionRequest;
import com.example.wallet_service.dto.PendingEmiCheckResponse;
import com.example.wallet_service.enums.InstallmentStatus;
import com.example.wallet_service.model.LoanInstallment;
import com.example.wallet_service.model.Wallet;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmiCheckService {

    private final LoanInstallmentRepository installmentRepository;
    private final WalletRepository walletRepository;
    private final WalletService walletService;

    @Transactional
    public PendingEmiCheckResponse checkAndDeductPendingEmi(Long userId) {
        log.info("Checking for pending EMI for user: {}", userId);

        List<LoanInstallment> pendingInstallments = installmentRepository
                .findPendingOrOverdueByUserIdAndDueDate(userId, LocalDate.now());

        if (pendingInstallments.isEmpty()) {
            log.info("No pending EMI found for user: {}", userId);
            return PendingEmiCheckResponse.builder()
                    .hasPendingEmi(false)
                    .canProceed(true)
                    .message("No pending EMI")
                    .build();
        }

        LoanInstallment pendingEmi = pendingInstallments.get(0);
        BigDecimal emiAmount = pendingEmi.getEmiAmount();

        log.info("Found pending EMI: loanId={}, installment={}, amount={}, dueDate={}",
                pendingEmi.getLoan().getId(),
                pendingEmi.getInstallmentNumber(),
                emiAmount,
                pendingEmi.getDueDate());

        Wallet wallet = walletRepository
                .findTopByUserIdOrderByCreatedAtDesc(userId)
                .orElse(null);


        if (wallet == null || wallet.getBalance().compareTo(emiAmount) < 0) {
            BigDecimal currentBalance = (wallet != null) ? wallet.getBalance() : BigDecimal.ZERO;
            BigDecimal shortfall = emiAmount.subtract(currentBalance);

            log.warn("Insufficient balance for EMI: required={}, available={}, shortfall={}",
                    emiAmount, currentBalance, shortfall);

            return PendingEmiCheckResponse.builder()
                    .hasPendingEmi(true)
                    .canProceed(false)
                    .emiAmount(emiAmount)
                    .currentBalance(currentBalance)
                    .shortfall(shortfall)
                    .loanId(pendingEmi.getLoan().getId())
                    .installmentNumber(pendingEmi.getInstallmentNumber())
                    .dueDate(pendingEmi.getDueDate())
                    .message("EMI payment of ₹" + emiAmount + " is due. " +
                            "Your wallet balance is ₹" + currentBalance + ". " +
                            "Please top up ₹" + shortfall + " to pay EMI before creating invoices.")
                    .build();
        }

        log.info("Sufficient balance available. Auto-deducting EMI: amount={}", emiAmount);

        LoanEmiDeductionRequest emiRequest = LoanEmiDeductionRequest.builder()
                .userId(userId)
                .loanId(pendingEmi.getLoan().getId())
                .installmentNumber(pendingEmi.getInstallmentNumber())
                .emiAmount(emiAmount)
                .build();

        CommissionDeductionResponse deductionResponse = walletService.deductLoanEmi(emiRequest);

        if (deductionResponse.isSuccess()) {
            pendingEmi.setStatus(InstallmentStatus.PAID);
            pendingEmi.setPaidDate(LocalDate.now());
            installmentRepository.save(pendingEmi);

            log.info("EMI auto-deducted and installment marked as PAID: loanId={}, installment={}",
                    pendingEmi.getLoan().getId(), pendingEmi.getInstallmentNumber());

            return PendingEmiCheckResponse.builder()
                    .hasPendingEmi(true)
                    .canProceed(true)
                    .emiAmount(emiAmount)
                    .currentBalance(deductionResponse.getPreviousBalance())
                    .newBalance(deductionResponse.getNewBalance())
                    .emiDeducted(true)
                    .loanId(pendingEmi.getLoan().getId())
                    .installmentNumber(pendingEmi.getInstallmentNumber())
                    .message("EMI of ₹" + emiAmount + " auto-deducted. " +
                            "New balance: ₹" + deductionResponse.getNewBalance() + ". " +
                            "You can now proceed with invoice generation.")
                    .build();
        } else {
            log.error("Failed to auto-deduct EMI: {}", deductionResponse.getMessage());
            return PendingEmiCheckResponse.builder()
                    .hasPendingEmi(true)
                    .canProceed(false)
                    .message("Failed to deduct EMI: " + deductionResponse.getMessage())
                    .build();
        }
    }
}