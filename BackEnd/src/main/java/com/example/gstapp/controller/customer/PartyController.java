package com.example.gstapp.controller.customer;

import com.example.gstapp.dto.customer.*;
import com.example.gstapp.service.authentication.SecurityService;
import com.example.gstapp.service.customer.PartyStatementService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@Slf4j
@RestController
@RequestMapping("/api/v1/parties")
@RequiredArgsConstructor
public class PartyController {

    private final PartyStatementService partyStatementService;
    private final SecurityService securityService;

    @GetMapping("/{partyId}/statement")
    public ResponseEntity<PartyStatementDTO> getPartyStatement(
            @PathVariable Long partyId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting party statement for partyId={}, userId={}, startDate={}, endDate={}", 
                partyId, userId, startDate, endDate);
        
        return ResponseEntity.ok(
                partyStatementService.buildStatement(partyId, userId, startDate, endDate)
        );
    }
}

