package com.example.gstapp.service.customer;

import com.example.gstapp.dto.customer.PartyStatementDTO;
import com.example.gstapp.dto.customer.PartyStatementEntryDTO;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * Handles the mapping of internal domain objects to Data Transfer Objects (DTOs).
 * <p>
 * This component is responsible for:
 * 1. Formatting data for the API response.
 * 2. Adding purely visual elements (like the "Opening Balance" row).
 * 3. decoupling the internal calculation model from the external API contract.
 */
@Slf4j
@Component
public class PartyStatementMapper {

    /**
     * Converts raw calculation data into the final API response DTO.
     *
     * @param partyId        The ID of the party.
     * @param partyName      The resolved name of the party.
     * @param openingBalance The initial balance.
     * @param startDate      The requested start date.
     * @param endDate        The requested end date.
     * @param calculatedStatementData The result from {@link PartyStatementCalculator}.
     * @return A fully populated {@link PartyStatementDTO}.
     */
    public PartyStatementDTO toDto(
            Long partyId,
            String partyName,
            BigDecimal openingBalance,
            LocalDate startDate,
            LocalDate endDate,
            PartyStatementCalculator.CalculatedStatementData calculatedStatementData
    ) {
        log.debug("Mapping calculation data to DTO for Party: {}", partyName);
        List<PartyStatementEntryDTO> partyStatementDTOList = new ArrayList<>();

        // 1. Add "Visual" opening Balance Row
        if (shouldShowOpeningBalance(openingBalance)) partyStatementDTOList.add(createOpeningBalanceEntry(partyName, startDate, openingBalance));

        // 2. Map Calculated Entries
        for (PartyStatementCalculator.CalculatedEntry entry : calculatedStatementData.entries()) {
            partyStatementDTOList.add(mapEntry(entry, partyName));
        }

        return new PartyStatementDTO(
                partyId,
                partyName,
                openingBalance,
                calculatedStatementData.closingBalance(),
                startDate,
                endDate,
                partyStatementDTOList
        );

    }

    private boolean shouldShowOpeningBalance(BigDecimal balance) {
        return balance != null && balance.compareTo(BigDecimal.ZERO) != 0;
    }

    private PartyStatementEntryDTO createOpeningBalanceEntry(String partyName, LocalDate date, BigDecimal balance) {
        return new PartyStatementEntryDTO(
                -1L,
                "Opening Balance",
                "Opening Balance",
                partyName,
                date != null ? date : LocalDate.now(),
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                balance,
                null
        );
    }

    private PartyStatementEntryDTO mapEntry(PartyStatementCalculator.CalculatedEntry data, String defaultPartyName) {
        return new PartyStatementEntryDTO(
                data.invoice().getId(),
                data.invoice().getStatus() != null ? data.invoice().getStatus() : "SALE",
                "Invoice #" + data.invoice().getInvoiceNumber(),
                data.invoice().getCustomer() != null ? data.invoice().getCustomer().getName() : defaultPartyName,
                data.invoice().getDate(),
                data.amount(),
                data.received(),
                data.currentBalance(),
                data.invoice().getInvoiceNumber()
        );
    }
}
