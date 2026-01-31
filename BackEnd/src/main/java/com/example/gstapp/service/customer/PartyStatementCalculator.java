package com.example.gstapp.service.customer;

import com.example.gstapp.model.invoice.Invoice;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/**
 * Pure domain logic component for Party Statement calculations.
 * <p>
 * Responsibilities:
 * 1. Filtering invoices by date range.
 * 2. Sorting invoices chronologically.
 * 3. Calculating running balances (ledger logic).
 * <p>
 * This class is stateless and side effect free, making it highly testable.
 */
@Slf4j
@Component
public class PartyStatementCalculator {

    /**
     * Container for the results of the calculation process.
     * @param entries The list of calculated invoice entries with running balances.
     * @param closingBalance The final balance at the end of the period.
     */
    public record CalculatedStatementData(
            List<CalculatedEntry> entries,
            BigDecimal closingBalance
    ) {}

    /**
     * Intermediate representation of a processed invoice entry.
     */
    public record CalculatedEntry(
            Invoice invoice,
            BigDecimal amount,
            BigDecimal received,
            BigDecimal currentBalance
    ) {}

    /**
     * Processes a raw list of invoices into a calculated statement.
     *
     * @param allInvoices  The complete list of invoices associated with the party.
     * @param startBalance The opening balance before the first invoice in this list.
     * @param startDate    Filter start date (inclusive).
     * @param endDate      Filter end date (inclusive).
     * @return A {@link CalculatedStatementData} object containing processed entries and closing balance.
     */
    public CalculatedStatementData processInvoice (List<Invoice> allInvoices, BigDecimal startBalance, LocalDate startDate, LocalDate endDate) {
        log.debug("Starting calculation. Initial Balance: {}, Total Raw Invoices: {}", startBalance, allInvoices.size());
        // 1. Filter and Sort
        List<Invoice> filteredInvoices = filterAndSort(allInvoices, startDate, endDate);

        if (filteredInvoices.size() != allInvoices.size()) {
            log.debug("Date filtering applied. Reduced invoice count from {} to {}", allInvoices.size(), filteredInvoices.size());
        }

        // 2. Calculate Running Balance
        List<CalculatedEntry> calculatedEntries = new ArrayList<>();

        // Calculate remaining amount for this specific transaction
        BigDecimal currentBalance = startBalance;

        for (Invoice invoice : filteredInvoices) {
            BigDecimal amount = safe(invoice.getGrandTotal(), invoice.getTotalAmount());
            BigDecimal received = safe(invoice.getPaidAmount());

            // The balance before this invoice is processed
            BigDecimal balanceBeforeInvoice = currentBalance;

            // Update the running balance
            currentBalance = balanceBeforeInvoice.add(amount).subtract(received);

            calculatedEntries.add(new CalculatedEntry(invoice, amount, received, currentBalance)); // currentBalance here refers to the balance after this invoice
        }

        return new CalculatedStatementData(calculatedEntries, currentBalance);
    }

    /**
     * Filters invoices based on the provided date window and sorts them by date ascending.
     * Null dates in invoices are treated as LocalDate. MIN for sorting.
     */
    private List<Invoice> filterAndSort(List<Invoice> invoices, LocalDate startDate, LocalDate endDate) {
        return invoices.stream()
                .filter(
                        inv -> {
                            LocalDate invDate = inv.getDate();
                            if (invDate == null) return true;
                            boolean afterStartDate = startDate == null || !invDate.isBefore(startDate);
                            boolean beforeEndDate = endDate == null || !invDate.isAfter(endDate);
                            return afterStartDate && beforeEndDate;
                        }
                )
                .sorted(Comparator.comparing(inv -> Optional.ofNullable(inv.getDate()).orElse(LocalDate.MIN)))
                .toList();
    }

    // Null-safe BigDecimal helper
    private BigDecimal safe(BigDecimal val) {
        return val != null ? val : BigDecimal.ZERO;
    }

    // Null-safe BigDecimal helper with fallback
    private BigDecimal safe(BigDecimal val, BigDecimal fallback) {
        return val != null ? val : (fallback != null ? fallback : BigDecimal.ZERO);
    }
}
