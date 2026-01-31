package com.example.wallet_service.service;

import com.example.wallet_service.dto.LoanRequest;
import com.example.wallet_service.dto.LoanResponse;
import com.example.wallet_service.model.CreditLoan;
import com.example.wallet_service.enums.InstallmentStatus;
import com.example.wallet_service.model.LoanInstallment;
import com.example.wallet_service.Repository.CreditLoanRepository;
import com.example.wallet_service.enums.LoanStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class CreditLoanService {

    private final CreditLoanRepository creditLoanRepository;
    private final com.example.wallet_service.adapter.UdaanIncomeAdapter udaanIncomeAdapter;
    private final com.example.wallet_service.client.UserClient userClient;

    @Transactional
    public LoanResponse applyForLoan(Long userId, LoanRequest request) {
        log.info("Applying for loan: User {}, {}", userId, request);

        // 1. Check for active loan
        if (creditLoanRepository.findActiveLoanByUserId(userId).isPresent()) {
            throw new IllegalStateException("You already have a pending or active loan application. Please wait for the current application to be processed before submitting a new one.");
        }

        // 2. Check Credit Worthiness via Udaan Adapter
        if (!udaanIncomeAdapter.isEligible(userId, request.getAmount())) {
            throw new IllegalStateException("Loan application denied by external credit check (Udaan).");
        }

        // 3. Create Loan Entity
        CreditLoan loan = CreditLoan.builder()
                .userId(userId)
                .amount(request.getAmount())
                .tenureMonths(request.getTenureMonths())

                .status(LoanStatus.PENDING)
                .userMessage(request.getMessage())
                .build();

        CreditLoan savedLoan = creditLoanRepository.save(loan);
        log.info("Loan application submitted: ID {}", savedLoan.getId());

        return mapToDTO(savedLoan);
    }

    @Transactional(readOnly = true)
    public List<LoanResponse> getLoansByUserId(Long userId) {
        return creditLoanRepository.findByUserId(userId).stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<LoanResponse> getPendingLoans() {
        return creditLoanRepository.findByStatus(LoanStatus.PENDING).stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<LoanResponse> getAllLoans() {
        return creditLoanRepository.findAll().stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public java.util.Optional<LoanResponse> getLoanById(Long loanId) {
        return creditLoanRepository.findById(loanId).map(this::mapToDTO);
    }

    @Transactional(readOnly = true)
    public List<com.example.wallet_service.dto.AdminLoanTableResponse> getAdminLoanTable() {
        return creditLoanRepository.findAllByOrderByRequestedAtDesc().stream()
                .map(loan -> {
                    String username = "Unknown";
                    try {
                        com.example.wallet_service.dto.UserDTO user = userClient.getUserById(loan.getUserId());
                        if (user != null) {
                            username = user.getUsername();
                        }
                    } catch (Exception e) {
                        log.error("Failed to fetch user for ID {}: {}", loan.getUserId(), e.getMessage());
                    }

                    return com.example.wallet_service.dto.AdminLoanTableResponse.builder()
                            .username(username)
                            .userId(loan.getUserId())
                            .requestedAmount(loan.getAmount())
                            .tenureMonths(loan.getTenureMonths())
                            .emiAmount(loan.getAmount().divide(BigDecimal.valueOf(loan.getTenureMonths()), 2,
                                    RoundingMode.HALF_UP))
                            .build();
                })
                .collect(Collectors.toList());
    }

    @Transactional
    public LoanResponse markLoanOnHold(Long loanId, String adminMessage) {
        CreditLoan loan = creditLoanRepository.findById(loanId)
                .orElseThrow(() -> new IllegalArgumentException("Loan not found with ID: " + loanId));

        if (loan.getStatus() != LoanStatus.PENDING) {
            throw new IllegalStateException("Only PENDING loans can be put ONHOLD. Current: " + loan.getStatus());
        }

        loan.setStatus(LoanStatus.ONHOLD);
        if (adminMessage != null && !adminMessage.trim().isEmpty()) {
            loan.setAdminMessage(adminMessage);
        }
        loan.setUserMessage("Your loan request is currently on hold by admin.");
        // Persist
        CreditLoan savedLoan = creditLoanRepository.save(loan);
        log.info("Loan marked ONHOLD: ID {}", loanId);
        return mapToDTO(savedLoan);
    }

    @Transactional
    public LoanResponse approveLoan(Long loanId, com.example.wallet_service.dto.LoanApprovalRequest request) {
        CreditLoan loan = creditLoanRepository.findById(loanId)
                .orElseThrow(() -> new IllegalArgumentException("Loan not found with ID: " + loanId));

        // Allow approval from ONHOLD as well? "Only loans in PENDING state can be put
        // ONHOLD".
        // Does not explicitly say ONHOLD cannot go to APPROVED. But Lifecycle says
        // PENDING -> APPROVED.
        // Usually ONHOLD -> APPROVED is valid. Let's stick to PENDING check first.
        // Wait, "Loan Status Lifecycle: PENDING, ONHOLD, APPROVED...". Transitions
        // usually flow.
        // Getting "Correct ONHOLD status visibility" implies it pauses there.
        // Standard flow: PENDING -> [ONHOLD] -> APPROVED.
        // Check requirement: "Reject if user has loan with status: PENDING, APPROVED or
        // ONGOING" (Existing rule).
        // If I put it ONHOLD, does it block new loans? Yes, logic says "Status IN
        // 'PENDING', 'APPROVED', 'ONGOING'".
        // Should I add 'ONHOLD' to that blocking list? Probably yes for safety, but
        // user said "Don't change any existing logic" which implies keep existing
        // SAFEGUARDS.
        // I will assume for now only PENDING -> APPROVED. If ONHOLD needed, admin might
        // need to move it back to PENDING or approve directly.
        // Updated rule: "Only admin can put a loan ONHOLD".
        // Let's allow PENDING or ONHOLD -> APPROVED.
        if (loan.getStatus() != LoanStatus.PENDING && loan.getStatus() != LoanStatus.ONHOLD) {
            throw new IllegalStateException(
                    "Loan status must be PENDING or ONHOLD to approve. Current: " + loan.getStatus());
        }

        loan.setStatus(LoanStatus.APPROVED);
        loan.setApprovedAt(LocalDateTime.now());

        // Handle optional admin inputs
        if (request != null) {
            if (request.getApprovedAmount() != null) {
                if (request.getApprovedAmount().compareTo(loan.getAmount()) > 0) {
                    throw new IllegalArgumentException("Approved amount cannot be greater than requested amount.");
                }
                loan.setApprovedAmount(request.getApprovedAmount());
            } else {
                loan.setApprovedAmount(loan.getAmount());
            }
            loan.setAdminMessage(request.getMessage());
        } else {
            loan.setApprovedAmount(loan.getAmount());
        }

        // Generate Installments based on Approved Amount
        generateInstallments(loan);

        CreditLoan savedLoan = creditLoanRepository.save(loan);
        log.info("Loan approved: ID {}", loanId);
        return mapToDTO(savedLoan);
    }

    @Transactional
    public LoanResponse approveLoanByUserId(com.example.wallet_service.dto.LoanApprovalRequest request) {
        Long userId = request.getUserId();
        if (userId == null) {
            throw new IllegalArgumentException("UserId is required for this operation");
        }

        CreditLoan loan = creditLoanRepository.findActiveLoanByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("No active loan found for User ID: " + userId));

        if (loan.getStatus() != LoanStatus.PENDING && loan.getStatus() != LoanStatus.ONHOLD) {
            throw new IllegalStateException("Loan must be PENDING or ONHOLD to approve. Current: " + loan.getStatus());
        }

        loan.setStatus(LoanStatus.APPROVED);
        loan.setApprovedAt(LocalDateTime.now());

        if (request.getApprovedAmount() != null) {
            if (request.getApprovedAmount().compareTo(loan.getAmount()) > 0) {
                throw new IllegalArgumentException("Approved amount cannot be greater than requested amount.");
            }
            loan.setApprovedAmount(request.getApprovedAmount());
        } else {
            loan.setApprovedAmount(loan.getAmount());
        }
        loan.setAdminMessage(request.getMessage());

        // Generate Installments
        generateInstallments(loan);

        CreditLoan savedLoan = creditLoanRepository.save(loan);
        log.info("Loan approved for User ID: {}", userId);
        return mapToDTO(savedLoan);
    }

    @Transactional
    public LoanResponse rejectLoan(Long loanId, String reason) {
        CreditLoan loan = creditLoanRepository.findById(loanId)
                .orElseThrow(() -> new IllegalArgumentException("Loan not found with ID: " + loanId));

        if (loan.getStatus() != LoanStatus.PENDING && loan.getStatus() != LoanStatus.ONHOLD) {
            throw new IllegalStateException(
                    "Loan status must be PENDING or ONHOLD to reject. Current: " + loan.getStatus());
        }

        loan.setStatus(LoanStatus.REJECTED);
        loan.setRejectionReason(reason);

        // Update admin message to rejection reason
        loan.setAdminMessage(reason);

        CreditLoan savedLoan = creditLoanRepository.save(loan);
        log.info("Loan rejected: ID {}", loanId);
        return mapToDTO(savedLoan);
    }

    @Transactional
    public LoanResponse rejectLoanByUserId(Long userId, String reason) {
        CreditLoan loan = creditLoanRepository.findActiveLoanByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("No active/pending loan found for User ID: " + userId));

        if (loan.getStatus() != LoanStatus.PENDING && loan.getStatus() != LoanStatus.ONHOLD) {
            throw new IllegalStateException(
                    "Loan status must be PENDING or ONHOLD to reject. Current: " + loan.getStatus());
        }

        loan.setStatus(LoanStatus.REJECTED);
        loan.setRejectionReason(reason);

        // Update admin message to rejection reason
        loan.setAdminMessage(reason);

        CreditLoan savedLoan = creditLoanRepository.save(loan);
        log.info("Loan rejected for User ID: {}", userId);
        return mapToDTO(savedLoan);
    }

    @Transactional
    public LoanResponse updateTransactionId(Long loanId, String transactionId) {
        CreditLoan loan = creditLoanRepository.findById(loanId)
                .orElseThrow(() -> new IllegalArgumentException("Loan not found with ID: " + loanId));

        loan.setTransactionId(transactionId);
        CreditLoan savedLoan = creditLoanRepository.save(loan);
        log.info("Transaction ID updated for Loan ID {}: {}", loanId, transactionId);
        return mapToDTO(savedLoan);
    }

    private void generateInstallments(CreditLoan loan) {
        // Use approved amount if available, otherwise requested amount
        BigDecimal principal = loan.getApprovedAmount() != null ? loan.getApprovedAmount() : loan.getAmount();
        int tenure = loan.getTenureMonths();
        // Simple division of Principal / Tenure (No Interest)
        BigDecimal monthlyAmount = principal.divide(BigDecimal.valueOf(tenure), 2, RoundingMode.HALF_UP);

        LocalDate nextDueDate = LocalDate.now().plusMonths(1);
        List<LoanInstallment> installments = new ArrayList<>();

        for (int i = 1; i <= tenure; i++) {
            LoanInstallment installment = LoanInstallment.builder()
                    .loan(loan)
                    .installmentNumber(i)
                    .emiAmount(monthlyAmount)
                    .dueDate(nextDueDate)
                    .status(InstallmentStatus.PENDING)
                    .paidDate(null) // Not paid yet
                    .build();

            installments.add(installment);
            nextDueDate = nextDueDate.plusMonths(1);
        }

        if (loan.getInstallments() == null) {
            loan.setInstallments(new ArrayList<>());
        }
        loan.getInstallments().clear();
        loan.getInstallments().addAll(installments);
    }

    private LoanResponse mapToDTO(CreditLoan loan) {
        return LoanResponse.builder()
                .loanId(loan.getId())
                .userId(loan.getUserId())
                .amount(loan.getAmount())
                .tenureMonths(loan.getTenureMonths())
                .status(loan.getStatus())
                .rejectionReason(loan.getRejectionReason())
                .adminMessage(loan.getAdminMessage())
                .userMessage(loan.getUserMessage())
                .createdAt(loan.getRequestedAt())
                .approvedAt(loan.getApprovedAt())
                .transactionId(loan.getTransactionId())
                .approvedAmount(loan.getApprovedAmount())
                .installments(loan.getInstallments() != null
                        ? loan.getInstallments().stream().map(this::mapInstallmentToDTO).collect(Collectors.toList())
                        : null)
                .build();
    }

    private com.example.wallet_service.dto.InstallmentDTO mapInstallmentToDTO(LoanInstallment installment) {
        return com.example.wallet_service.dto.InstallmentDTO.builder()
                .installmentId(installment.getId())
                .installmentNumber(installment.getInstallmentNumber())
                .emiAmount(installment.getEmiAmount())
                .dueDate(installment.getDueDate())
                .paidDate(installment.getPaidDate())
                .status(installment.getStatus())
                .build();
    }
}
