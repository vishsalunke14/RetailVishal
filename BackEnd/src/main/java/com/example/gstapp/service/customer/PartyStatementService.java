package com.example.gstapp.service.customer;

import com.example.gstapp.dto.customer.*;
import com.example.gstapp.exception.ResourceNotFoundException;
import com.example.gstapp.model.customer.Customer;
import com.example.gstapp.model.invoice.Invoice;
import com.example.gstapp.model.customer.Supplier;
import com.example.gstapp.repository.customer.CustomerRepository;
import com.example.gstapp.repository.invoice.InvoiceRepository;
import com.example.gstapp.repository.customer.SupplierRepository;
import com.example.gstapp.validator.PartyStatementValidator;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/**
 * Service orchestrator for Party Statements.
 * <p>
 * This service coordinates the data retrieval and processing flow.
 * It delegates specific concerns to specialized components:
 * <ul>
 * <li>Validation -> {@link PartyStatementValidator}</li>
 * <li>Calculation -> {@link PartyStatementCalculator}</li>
 * <li>Mapping -> {@link PartyStatementMapper}</li>
 * </ul>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PartyStatementService {

    private final SupplierRepository supplierRepository;
    private final CustomerRepository customerRepository;
    private final InvoiceRepository invoiceRepository;

    private final PartyStatementValidator validator;
    private final PartyStatementCalculator calculator;
    private final PartyStatementMapper mapper;

    /**
     * Builds a complete statement for a specific party within a date range.
     *
     * @param partyId   The ID of the party (Supplier or Customer).
     * @param userId    The ID of the user requesting the statement.
     * @param startDate The start date for the statement (inclusive).
     * @param endDate   The end date for the statement (inclusive).
     * @return A DTO containing the statement details, entries, and summary.
     * @throws com.example.gstapp.exception.ResourceNotFoundException if validation fails.
     */
    @Transactional
    public PartyStatementDTO buildStatement(Long partyId, Long userId, LocalDate startDate, LocalDate endDate) {
        log.info("Building statement for Party: {}, User: {}, DateRange: {} to {}", partyId, userId, startDate, endDate);

        // 1. Validate inputs and access rights immediately
        validator.validateStatementRequest(partyId, userId, startDate, endDate);

        // 2. Data Retrieval Concern: Fetch necessary entities
        Supplier supplier = findSupplier(partyId, userId).orElse(null);
        Customer customer = findCustomer(partyId, userId).orElse(null);

        // Resolve which Customer entity is linked to the invoices
        if (supplier == null && customer == null) {
            throw new ResourceNotFoundException("Party", partyId);
        }

        log.debug("Entity Resolution - Supplier found: {}, Customer found: {}", supplier != null, customer != null);

        // Resolve which Customer entity is linked to the invoices
        Customer invoiceCustomer = resolveInvoiceCustomer(customer, supplier, userId);

        // Fetch raw data
        List<Invoice> invoices = fetchInvoices(invoiceCustomer, userId);
        log.info("Fetched {} raw invoices from database", invoices.size());

        // 3. Preparation: Determine name and initial balance
        String partyName = determinePartyName(supplier, invoiceCustomer);
        BigDecimal openingBalance = Optional.ofNullable(supplier)
                .map(Supplier::getOpeningBalance)
                .orElse(BigDecimal.ZERO);

        // 4. Calculation Concern: Delegate math and logic
        var calculatedData = calculator.processInvoice(invoices, openingBalance, startDate, endDate);

        log.info("Statement calculation complete. Closing Balance: {}", calculatedData.closingBalance());

        // 5. Response Concern: Delegate DTO creation
        return mapper.toDto(partyId, partyName, openingBalance, startDate, endDate, calculatedData);

    }

    /**
     * Fetches invoices for the resolved customer.
     * If userId is provided, it scopes the query to that user for security.
     */
    private Optional<Supplier> findSupplier(Long id, Long userId) {
        if (userId != null) {
            log.debug("No Invoice Customer resolved, returning empty invoice list.");
            return supplierRepository.findByIdAndUserId(id, userId);
        }
        return supplierRepository.findById(id);
    }


    private Optional<Customer> findCustomer(Long id, Long userId) {
        if (userId != null) {
            return customerRepository.findByIdAndUserId(id, userId);
        }
        return customerRepository.findById(id);
    }

    /**
     * Resolves the Customer entity used for invoice lookups.
     * <p>
     * Logic:
     * 1. If 'customer' is found directly, use it.
     * 2. If 'supplier' is found, try to find a matching 'customer' by phone or name.
     */
    private Customer resolveInvoiceCustomer(Customer customer, Supplier supplier, Long userId) {
        if (customer != null) return customer;
        if (supplier == null) return null;
        // Mapping logic: Supplier -> Customer via Phone/Name
        if (userId != null && supplier.getPhone() != null) {
            log.debug("Attempting to map Supplier to Customer via phone/name for User: {}", userId);
            List<Customer> customers = customerRepository.findByPhoneAndUser_Id(supplier.getPhone(), userId);
            return customers.stream().findFirst().orElseGet(() -> {
                 log.debug("Phone lookup failed, trying Name lookup: {}", supplier.getName());
                 return customerRepository.findByNameAndUserId(supplier.getName(), userId).orElse(null);
            });
        }
        return null;
    }

    private List<Invoice> fetchInvoices(Customer invoiceCustomer, Long userId) {
        if (invoiceCustomer != null) {
            if (userId != null) {
                return invoiceRepository
                        .findByUserIdAndCustomer_Id(userId, invoiceCustomer.getId(), Pageable.unpaged())
                        .getContent();
            }
            return invoiceRepository.findByCustomer_Id(invoiceCustomer.getId());
        }
        // No customer mapped, so return empty list
        return List.of();
    }

    private String determinePartyName(Supplier supplier, Customer customer) {
        if (supplier != null) return supplier.getName();
        if (customer != null) return customer.getName();
        return "Party";
    }

}
