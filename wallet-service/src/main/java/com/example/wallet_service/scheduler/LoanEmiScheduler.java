package com.example.wallet_service.scheduler;

import com.example.wallet_service.Repository.CreditLoanRepository;
import com.example.wallet_service.Repository.LoanInstallmentRepository;
import com.example.wallet_service.dto.CommissionDeductionResponse;
import com.example.wallet_service.dto.LoanEmiDeductionRequest;
import com.example.wallet_service.enums.InstallmentStatus;
import com.example.wallet_service.enums.LoanStatus;
import com.example.wallet_service.model.CreditLoan;
import com.example.wallet_service.model.LoanInstallment;
import com.example.wallet_service.service.WalletService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class LoanEmiScheduler {

    private final LoanInstallmentRepository installmentRepository;
    private final CreditLoanRepository loanRepository;
    private final WalletService walletService;

    @Scheduled(cron = "0 0 2 * * ?")
    @Transactional
    public void processPendingEmis() {
        log.info("Starting daily EMI deduction job");

        LocalDate today = LocalDate.now();

        List<LoanInstallment> dueInstallments = installmentRepository
                .findByStatusAndDueDateLessThanEqual(InstallmentStatus.PENDING, today);

        log.info("Found {} pending EMI installments due for payment", dueInstallments.size());

        int successCount = 0;
        int failureCount = 0;

        for (LoanInstallment installment : dueInstallments) {
            try {
                CreditLoan loan = installment.getLoan();

                if (loan.getStatus() != LoanStatus.ACTIVE) {
                    log.warn("Skipping installment {} - loan {} is not active (status: {})",
                            installment.getId(), loan.getId(), loan.getStatus());
                    continue;
                }

                log.info("Processing EMI: loanId={}, installment={}, amount={}, dueDate={}",
                        loan.getId(), installment.getInstallmentNumber(),
                        installment.getEmiAmount(), installment.getDueDate());

                // Prepare deduction request
                LoanEmiDeductionRequest request = LoanEmiDeductionRequest.builder()
                        .userId(loan.getUserId())
                        .loanId(loan.getId())
                        .installmentNumber(installment.getInstallmentNumber())
                        .emiAmount(installment.getEmiAmount())
                        .build();

                CommissionDeductionResponse response = walletService.deductLoanEmi(request);

                if (response.isSuccess()) {
                    // Update installment status
                    installment.setStatus(InstallmentStatus.PAID);
                    installment.setPaidDate(LocalDate.now());
                    installmentRepository.save(installment);

                    successCount++;
                    log.info("EMI deducted successfully: loanId={}, installment={}, amount={}",
                            loan.getId(), installment.getInstallmentNumber(), installment.getEmiAmount());

                    checkAndCloseLoan(loan);

                } else {
                    // Mark as overdue if payment failed
                    installment.setStatus(InstallmentStatus.OVERDUE);
                    installmentRepository.save(installment);

                    failureCount++;
                    log.error("EMI deduction failed: loanId={}, installment={}, reason={}",
                            loan.getId(), installment.getInstallmentNumber(), response.getMessage());

                }

            } catch (Exception e) {
                failureCount++;
                log.error("Error processing EMI for installment {}: {}",
                        installment.getId(), e.getMessage(), e);
            }
        }

        log.info("EMI deduction job completed: success={}, failures={}", successCount, failureCount);
    }

    private void checkAndCloseLoan(CreditLoan loan) {
        // Get all installments for this loan
        List<LoanInstallment> installments = installmentRepository.findByLoanId(loan.getId());

        boolean allPaid = installments.stream()
                .allMatch(inst -> inst.getStatus() == InstallmentStatus.PAID);

        if (allPaid) {
            loan.setStatus(LoanStatus.COMPLETED);
            loanRepository.save(loan);
            log.info("Loan {} marked as COMPLETED - all installments paid", loan.getId());

        }
    }

    @Transactional
    public CommissionDeductionResponse processSpecificEmi(Long installmentId) {
        log.info("Manual EMI processing triggered for installment: {}", installmentId);

        LoanInstallment installment = installmentRepository.findById(installmentId)
                .orElseThrow(() -> new RuntimeException("Installment not found: " + installmentId));

        CreditLoan loan = installment.getLoan();

        LoanEmiDeductionRequest request = LoanEmiDeductionRequest.builder()
                .userId(loan.getUserId())
                .loanId(loan.getId())
                .installmentNumber(installment.getInstallmentNumber())
                .emiAmount(installment.getEmiAmount())
                .build();

        CommissionDeductionResponse response = walletService.deductLoanEmi(request);

        if (response.isSuccess()) {
            installment.setStatus(InstallmentStatus.PAID);
            installment.setPaidDate(LocalDate.now());
            installmentRepository.save(installment);
            checkAndCloseLoan(loan);
        }

        return response;
    }
}