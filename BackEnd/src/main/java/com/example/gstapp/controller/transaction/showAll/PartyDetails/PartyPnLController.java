package com.example.gstapp.controller.transaction.showAll.PartyDetails;

import com.example.gstapp.dto.transaction.showAll.PartDetails.PartyPnLDTO;
import com.example.gstapp.service.transaction.showAll.PartyDetails.PartyPnLService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/reports/party-pnl")
@RequiredArgsConstructor
public class PartyPnLController {

    private final PartyPnLService partyPnLService;

    @GetMapping
    public ResponseEntity<List<PartyPnLDTO>> getPartyWisePnL(
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
            Authentication authentication) {

        Long userId = getUserIdFromAuth(authentication);

        if (startDate == null || endDate == null) {
            return ResponseEntity.ok(partyPnLService.getCurrentYearPartyPnL(userId));
        }

        List<PartyPnLDTO> report = partyPnLService.getPartyWisePnL(userId, startDate, endDate);
        return ResponseEntity.ok(report);
    }

    @GetMapping("/{supplierId}")
    public ResponseEntity<PartyPnLDTO> getPartyPnLById(
            @PathVariable Long supplierId,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
            Authentication authentication) {

        Long userId = getUserIdFromAuth(authentication);

        if (startDate == null) {
            startDate = getFinancialYearStart();
        }
        if (endDate == null) {
            endDate = LocalDateTime.now();
        }

        PartyPnLDTO report = partyPnLService.getPartyPnLById(supplierId, userId, startDate, endDate);
        return ResponseEntity.ok(report);
    }

    @GetMapping("/current-year")
    public ResponseEntity<List<PartyPnLDTO>> getCurrentYearPnL(Authentication authentication) {
        Long userId = getUserIdFromAuth(authentication);
        List<PartyPnLDTO> report = partyPnLService.getCurrentYearPartyPnL(userId);
        return ResponseEntity.ok(report);
    }

    private Long getUserIdFromAuth(Authentication authentication) {
        return 1L;
    }

    private LocalDateTime getFinancialYearStart() {
        LocalDateTime now = LocalDateTime.now();
        int year = now.getMonthValue() >= 4 ? now.getYear() : now.getYear() - 1;
        return LocalDateTime.of(year, 4, 1, 0, 0);
    }
}