package com.example.gstapp.service.invoice;

import com.example.gstapp.dto.report.SaleTransactionDTO;
import com.example.gstapp.dto.report.SalesReportRequest;
import com.example.gstapp.dto.report.SalesReportResponse;
import com.example.gstapp.model.invoice.Invoice;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.invoice.InvoiceRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class InvoiceReportService {

        private final InvoiceRepository invoiceRepository;
        private final UserRepository userRepository;

        public SalesReportResponse getSaleReport(String username, SalesReportRequest request) {
                // Get userId from username
                User user = userRepository.findByUsername(username)
                                .orElseThrow(() -> {
                                        log.error("User not found: {}", username);
                                        return new RuntimeException("User not found: " + username);
                                });
                Long userId = user.getId();
                log.debug("Fetching sale report for user: {} (userId: {})", username, userId);

                LocalDate startDate = request.getStartDate();
                LocalDate endDate = request.getEndDate();
                String partyFilter = request.getPartyFilter();
                String transactionType = request.getTransactionType();

                List<Invoice> invoices = fetchInvoicesByFilters(
                                userId,
                                startDate,
                                endDate,
                                partyFilter,
                                transactionType);

                BigDecimal totalSale = calculateTotalSale(invoices);
                BigDecimal totalBalanceDue = calculateTotalBalanceDue(invoices);

                List<SaleTransactionDTO> transactions = invoices.stream()
                                .map(this::convertToDTO)
                                .collect(Collectors.toList());

                return new SalesReportResponse(
                                invoices.size(),
                                totalSale,
                                totalBalanceDue,
                                transactions);
        }

        private List<Invoice> fetchInvoicesByFilters(
                        Long userId,
                        LocalDate startDate,
                        LocalDate endDate,
                        String partyFilter,
                        String transactionType) {
                boolean isAllParty = "ALL_PARTY".equalsIgnoreCase(partyFilter);
                boolean isAllTransactionType = "ALL".equalsIgnoreCase(transactionType);

                if (isAllParty && isAllTransactionType) {
                        return invoiceRepository.findAllByDateBetweenAndUser_Id(startDate, endDate, userId);
                } else if (isAllParty) {
                        return invoiceRepository.findByDateBetweenAndStatusAndUser_Id(
                                        startDate,
                                        endDate,
                                        transactionType,
                                        userId);
                } else if (isAllTransactionType) {
                        return invoiceRepository.findByDateBetweenAndCustomerNameAndUser_Id(
                                        startDate,
                                        endDate,
                                        partyFilter,
                                        userId);
                } else {
                        return invoiceRepository.findByDateBetweenAndCustomerNameAndStatusAndUser_Id(
                                        startDate,
                                        endDate,
                                        partyFilter,
                                        transactionType,
                                        userId);
                }
        }

        private BigDecimal calculateTotalSale(List<Invoice> invoices) {
                return invoices.stream()
                                .map(Invoice::getTotalAmount)
                                .reduce(BigDecimal.ZERO, BigDecimal::add);
        }

        private BigDecimal calculateTotalBalanceDue(List<Invoice> invoices) {
                return invoices.stream()
                                .map(Invoice::getRemainingAmount)
                                .reduce(BigDecimal.ZERO, BigDecimal::add);
        }

        private SaleTransactionDTO convertToDTO(Invoice invoice) {
                String customerName = invoice.getCustomer() != null
                                ? invoice.getCustomer().getName()
                                : "Unknown";

                return new SaleTransactionDTO(
                                invoice.getId(),
                                customerName,
                                invoice.getInvoiceNumber(),
                                invoice.getDate(),
                                invoice.getTotalAmount(),
                                invoice.getRemainingAmount(),
                                invoice.getStatus());
        }

        public SalesReportResponse getCurrentMonthReport(String username) {
                LocalDate now = LocalDate.now();
                LocalDate startOfMonth = now.withDayOfMonth(1);
                LocalDate endOfMonth = now.withDayOfMonth(now.lengthOfMonth());

                SalesReportRequest request = new SalesReportRequest(
                                startOfMonth,
                                endOfMonth,
                                "ALL",
                                "ALL_PARTY");

                return getSaleReport(username, request);
        }
}