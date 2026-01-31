package com.example.gstapp.dto.customer;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Represents a single row inside a party statement.
 */
public record PartyStatementEntryDTO(
        Long id,
        String type,
        String description,
        String counterparty,
        LocalDate date,
        BigDecimal amount,
        BigDecimal receivedAmount,
        BigDecimal balance,
        String invoiceNumber
) {}

