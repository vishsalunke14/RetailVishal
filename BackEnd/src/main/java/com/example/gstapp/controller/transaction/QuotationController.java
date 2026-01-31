package com.example.gstapp.controller.transaction;

import com.example.gstapp.dto.transaction.QuotationRequestDTO;
import com.example.gstapp.dto.transaction.QuotationResponseDTO;
import com.example.gstapp.service.transaction.QuotationService;
import com.example.gstapp.service.authentication.SecurityService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@Slf4j
@RestController
@RequestMapping("/api/v1/quotations")
@RequiredArgsConstructor
public class QuotationController {

    private final QuotationService quotationService;
    private final SecurityService securityService;
    
    @PostMapping
    public ResponseEntity<QuotationResponseDTO> createQuotation(@Valid @RequestBody QuotationRequestDTO requestDTO) {
        Long userId = securityService.getCurrentUserId();
        log.info("Creating quotation for userId={}", userId);
        try {
            requestDTO.setUserId(userId);
            QuotationResponseDTO created = quotationService.createQuotation(requestDTO);
            log.debug("Quotation created successfully: id={}", created.getId());
            return ResponseEntity.ok(created);
        } catch (Exception e) {
            log.error("Error creating quotation for userId={}", userId, e);
            return ResponseEntity.badRequest().build();
        }
    }
    
    @GetMapping
    public ResponseEntity<List<QuotationResponseDTO>> getQuotationsByUser() {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting quotations for userId={}", userId);
        List<QuotationResponseDTO> quotations = quotationService.getQuotationsByUser(userId);
        return ResponseEntity.ok(quotations);
    }

    @GetMapping("/{id}")
    public ResponseEntity<QuotationResponseDTO> getQuotationById(@PathVariable Long id) {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting quotation id={} for userId={}", id, userId);
        Optional<QuotationResponseDTO> quotation = quotationService.getQuotationById(id, userId);
        if (quotation.isPresent()) {
            return ResponseEntity.ok(quotation.get());
        }
        log.warn("Quotation not found: id={}, userId={}", id, userId);
        return ResponseEntity.notFound().build();
    }

    @PutMapping("/{id}")
    public ResponseEntity<QuotationResponseDTO> updateQuotation(
            @PathVariable Long id,
            @Valid @RequestBody QuotationRequestDTO requestDTO) {
        Long userId = securityService.getCurrentUserId();
        log.info("Updating quotation id={} for userId={}", id, userId);
        try {
            requestDTO.setUserId(userId);
            QuotationResponseDTO updated = quotationService.updateQuotation(id, requestDTO);
            log.debug("Quotation updated successfully: id={}", id);
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            log.error("Error updating quotation id={} for userId={}", id, userId, e);
            return ResponseEntity.badRequest().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteQuotation(@PathVariable Long id) {
        Long userId = securityService.getCurrentUserId();
        log.info("Deleting quotation id={} for userId={}", id, userId);
        try {
            quotationService.deleteQuotation(id, userId);
            log.debug("Quotation deleted successfully: id={}", id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            log.error("Error deleting quotation id={} for userId={}", id, userId, e);
            return ResponseEntity.badRequest().build();
        }
    }
}

