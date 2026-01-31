package com.example.gstapp.dto.customer;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * DTO returned by the party statement API.
 */
public record PartyStatementDTO(
        Long partyId,
        String partyName,
        BigDecimal openingBalance,
        BigDecimal closingBalance,
        LocalDate startDate,
        LocalDate endDate,
        List<PartyStatementEntryDTO> transactions
) {
}

