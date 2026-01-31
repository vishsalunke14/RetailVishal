package com.example.gstapp.validator;

import com.example.gstapp.exception.ResourceNotFoundException;
import com.example.gstapp.repository.customer.CustomerRepository;
import com.example.gstapp.repository.customer.SupplierRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

import static com.example.gstapp.util.constants.ExceptionMessageConstants.*;

/**
 * Validates the integrity and security of the Party Statement request.
 * <p>
 * This component ensures that requests fail fast before any expensive database
 * queries or business logic are executed. It enforces:
 * <ul>
 * <li>Non-null constraints on required IDs.</li>
 * <li>Logical consistency of date ranges.</li>
 * <li>Resource existence and ownership (Security).</li>
 * </ul>
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PartyStatementValidator {

    private final CustomerRepository customerRepository;
    private final SupplierRepository supplierRepository;

    /**
     * Validates inputs for Party Statement generation.
     * Checks for nulls, invalid date ranges, and verifies that the Party exists
     * and belongs to the authenticated user.
     *
     * @param partyId   The ID of the party (Supplier or Customer)
     * @param userId    The ID of the currently logged-in user
     * @param startDate Filter start date
     * @param endDate   Filter end date
     * @throws IllegalArgumentException if inputs are invalid
     * @throws ResourceNotFoundException if the party does not exist or user lacks access
     */
    public void validateStatementRequest(Long partyId, Long userId, LocalDate startDate, LocalDate endDate) {
        log.debug("Validating request for Party: {}, User: {}", partyId, userId);
        // 1. Basic Input Check
        if (partyId == null) {
            log.error("Validation failed: Party ID is null");
            throw new IllegalArgumentException(PARTY_ID_NULL);
        }
        if (userId == null) {
            log.error("Validation failed: User ID is null");
            throw new IllegalArgumentException(USER_ID_NULL);
        }

        // 2. Validate Date Range
        validateDateRange(startDate, endDate);

        // 3. Resource Existence and Access Control
        validatePartyExistsAndBelongsToUser(partyId, userId);
    }

    /**
     * internal check to ensure start date does not succeed end date.
     */
    private void validateDateRange(LocalDate startDate, LocalDate endDate) {
        if (startDate != null && endDate != null) {
            if (startDate.isAfter(endDate)) {
                log.warn("Validation failed: StartDate {} is after EndDate {}", startDate, endDate);
                throw new IllegalArgumentException(START_DATE_AFTER_END_DATE);
            }
        }
    }

    /**
     * Verifies party existence and ownership.
     * <p>
     * Note: This prevents Horizontal Privilege Escalation (IDOR) by explicitly
     * checking the `userId` alongside the `partyId`.
     */
    private void validatePartyExistsAndBelongsToUser(Long partyId, Long userId) {
        // Check if Party exists as a Supplier for this User
        boolean isSupplier = supplierRepository.findByIdAndUserId(partyId, userId).isPresent();
        if (isSupplier) {
            return; // Found and valid
        }

        // Check if Party exists as a Customer for this User
        boolean isCustomer = customerRepository.findByIdAndUserId(partyId, userId).isPresent();
        if (isCustomer) {
            return; // Found and valid
        }

        // If neither, throw exception (covers both "doesn't exist" and "unauthorized" scenarios)
        log.warn("Security/Resource Check Failed: Party {} not found or does not belong to User {}", partyId, userId);
        throw new ResourceNotFoundException(PARTY_NOT_FOUND, partyId);
    }

}
