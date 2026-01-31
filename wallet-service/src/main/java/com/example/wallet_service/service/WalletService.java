package com.example.wallet_service.service;

import com.example.wallet_service.Repository.WalletRepository;
import com.example.wallet_service.Repository.WalletTransactionRepository;
import com.example.wallet_service.dto.CommissionDeductionRequest;
import com.example.wallet_service.dto.CommissionDeductionResponse;
import com.example.wallet_service.dto.LoanEmiDeductionRequest;
import com.example.wallet_service.enums.TransactionType;
import com.example.wallet_service.model.Wallet;
import com.example.wallet_service.model.WalletTransaction;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
@RequiredArgsConstructor
@Slf4j
public class WalletService {

        private final WalletRepository walletRepo;
        private final WalletTransactionRepository transactionRepo;

        private static final BigDecimal COMMISSION_RATE = new BigDecimal("0.0005");

        @Transactional
        public void credit(WalletTransaction txn) {
                BigDecimal currentBalance = getLatestBalance(txn.getUserId());

                BigDecimal openingBalance = currentBalance;
                BigDecimal closingBalance = openingBalance.add(txn.getAmount());

                txn.setType(TransactionType.CREDIT);
                txn.setOpeningBalance(openingBalance);
                txn.setClosingBalance(closingBalance);
                txn.setStatus("SUCCESS");

                Wallet wallet = new Wallet();
                wallet.setUserId(txn.getUserId());
                wallet.setBalance(closingBalance);
                wallet.setCommission(null);
                wallet.setInvoiceId(null);
                wallet.setLoanId(null);
                wallet.setInstallmentNumber(null);

                walletRepo.save(wallet);
                transactionRepo.save(txn);

                log.info("Wallet credited: userId={}, amount={}, balance={}",
                                txn.getUserId(), txn.getAmount(), closingBalance);
        }

        @Transactional
        public CommissionDeductionResponse deductInvoiceCommission(CommissionDeductionRequest request) {
                log.info("Processing invoice commission deduction: userId={}, invoiceId={}, invoiceTotal={}",
                                request.getUserId(), request.getInvoiceId(), request.getInvoiceTotal());

                BigDecimal currentBalance = getLatestBalance(request.getUserId());

                BigDecimal commissionAmount = request.getInvoiceTotal()
                                .multiply(COMMISSION_RATE)
                                .setScale(2, RoundingMode.HALF_UP);

                log.info("Calculated commission: {} (0.05% of {})", commissionAmount, request.getInvoiceTotal());

                if (currentBalance.compareTo(commissionAmount) < 0) {
                        log.error("Insufficient balance: available={}, required={}", currentBalance, commissionAmount);
                        return insufficientBalanceResponse(currentBalance, commissionAmount);
                }

                BigDecimal openingBalance = currentBalance;
                BigDecimal closingBalance = openingBalance.subtract(commissionAmount);

                Wallet wallet = new Wallet();
                wallet.setUserId(request.getUserId());
                wallet.setBalance(closingBalance);
                wallet.setCommission(commissionAmount);
                wallet.setInvoiceId(request.getInvoiceId());
                wallet.setLoanId(null);
                wallet.setInstallmentNumber(null);

                walletRepo.save(wallet);

                log.info("Invoice commission deducted: userId={}, invoiceId={}, amount={}, oldBalance={}, newBalance={}",
                                request.getUserId(), request.getInvoiceId(), commissionAmount, openingBalance,
                                closingBalance);

                return CommissionDeductionResponse.builder()
                                .success(true)
                                .message("Commission deducted successfully")
                                .commissionAmount(commissionAmount)
                                .previousBalance(openingBalance)
                                .newBalance(closingBalance)
                                .transactionId(null)
                                .build();
        }

        @Transactional
        public CommissionDeductionResponse deductLoanEmi(LoanEmiDeductionRequest request) {
                log.info("Processing loan EMI deduction: userId={}, loanId={}, installment={}, emiAmount={}",
                                request.getUserId(), request.getLoanId(), request.getInstallmentNumber(),
                                request.getEmiAmount());

                BigDecimal openingBalance = getLatestBalance(request.getUserId());

                if (openingBalance.compareTo(request.getEmiAmount()) < 0) {
                        log.error("Insufficient balance for EMI: available={}, required={}",
                                        openingBalance, request.getEmiAmount());
                        return insufficientBalanceResponse(openingBalance, request.getEmiAmount());
                }

                BigDecimal closingBalance = openingBalance.subtract(request.getEmiAmount());

                Wallet wallet = new Wallet();
                wallet.setUserId(request.getUserId());
                wallet.setBalance(closingBalance);
                wallet.setLoanId(request.getLoanId());
                wallet.setInstallmentNumber(request.getInstallmentNumber());
                wallet.setInvoiceId(null);
                wallet.setCommission(null);

                walletRepo.save(wallet);

                log.info("Loan EMI deducted: userId={}, loanId={}, installment={}, amount={}, oldBalance={}, newBalance={}",
                                request.getUserId(), request.getLoanId(), request.getInstallmentNumber(),
                                request.getEmiAmount(), openingBalance, closingBalance);

                return CommissionDeductionResponse.builder()
                                .success(true)
                                .message("EMI deducted successfully")
                                .commissionAmount(request.getEmiAmount())
                                .previousBalance(openingBalance)
                                .newBalance(closingBalance)
                                .transactionId(null)
                                .build();
        }

        @Transactional(readOnly = true)
        public BigDecimal getBalance(Long userId) {
                return walletRepo.findLatestByUserId(userId)
                                .map(Wallet::getBalance)
                                .orElse(BigDecimal.ZERO);
        }

        private BigDecimal getLatestBalance(Long userId) {
                return walletRepo.findTopByUserIdOrderByCreatedAtDesc(userId)
                                .map(Wallet::getBalance)
                                .orElse(BigDecimal.ZERO);
        }

        private CommissionDeductionResponse insufficientBalanceResponse(
                        BigDecimal available, BigDecimal required) {

                return CommissionDeductionResponse.builder()
                                .success(false)
                                .message("Insufficient wallet balance. Required: " + required + ", Available: "
                                                + available)
                                .commissionAmount(required)
                                .previousBalance(available)
                                .newBalance(available)
                                .transactionId(null)
                                .build();
        }
}