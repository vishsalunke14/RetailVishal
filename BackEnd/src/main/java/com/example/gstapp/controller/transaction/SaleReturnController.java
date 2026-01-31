package com.example.gstapp.controller.transaction;

import com.example.gstapp.dto.transaction.SaleReturnRequestDTO;
import com.example.gstapp.dto.transaction.SaleReturnResponseDTO;
import com.example.gstapp.service.transaction.SaleReturnService;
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
@RequestMapping("/api/v1/sale-returns")
@RequiredArgsConstructor
public class SaleReturnController {

    private final SaleReturnService saleReturnService;
    private final SecurityService securityService;

    @PostMapping
    public ResponseEntity<SaleReturnResponseDTO> createSaleReturn(@Valid @RequestBody SaleReturnRequestDTO requestDTO) {
        Long userId = securityService.getCurrentUserId();
        log.info("Creating sale return for userId={}", userId);
        try {
            requestDTO.setUserId(userId);
            SaleReturnResponseDTO created = saleReturnService.createSaleReturn(requestDTO);
            log.debug("Sale return created successfully: id={}", created.getId());
            return ResponseEntity.ok(created);
        } catch (Exception e) {
            log.error("Error creating sale return for userId={}", userId, e);
            return ResponseEntity.badRequest().build();
        }
    }
    
    @GetMapping
    public ResponseEntity<List<SaleReturnResponseDTO>> getSaleReturnsByUser() {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting sale returns for userId={}", userId);
        List<SaleReturnResponseDTO> saleReturns = saleReturnService.getSaleReturnsByUser(userId);
        return ResponseEntity.ok(saleReturns);
    }

    @GetMapping("/sale-invoice/{saleInvoiceId}")
    public ResponseEntity<List<SaleReturnResponseDTO>> getSaleReturnsBySaleInvoice(
            @PathVariable Long saleInvoiceId) {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting sale returns for userId={}, saleInvoiceId={}", userId, saleInvoiceId);
        List<SaleReturnResponseDTO> saleReturns = saleReturnService.getSaleReturnsBySaleInvoice(userId, saleInvoiceId);
        return ResponseEntity.ok(saleReturns);
    }

    @GetMapping("/{id}")
    public ResponseEntity<SaleReturnResponseDTO> getSaleReturnById(@PathVariable Long id) {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting sale return id={} for userId={}", id, userId);
        Optional<SaleReturnResponseDTO> saleReturn = saleReturnService.getSaleReturnById(id, userId);
        if (saleReturn.isPresent()) {
            return ResponseEntity.ok(saleReturn.get());
        }
        log.warn("Sale return not found: id={}, userId={}", id, userId);
        return ResponseEntity.notFound().build();
    }

    @PutMapping("/{id}")
    public ResponseEntity<SaleReturnResponseDTO> updateSaleReturn(
            @PathVariable Long id,
            @Valid @RequestBody SaleReturnRequestDTO requestDTO) {
        Long userId = securityService.getCurrentUserId();
        log.info("Updating sale return id={} for userId={}", id, userId);
        try {
            requestDTO.setUserId(userId);
            SaleReturnResponseDTO updated = saleReturnService.updateSaleReturn(id, requestDTO);
            log.debug("Sale return updated successfully: id={}", id);
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            log.error("Error updating sale return id={} for userId={}", id, userId, e);
            return ResponseEntity.badRequest().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSaleReturn(@PathVariable Long id) {
        Long userId = securityService.getCurrentUserId();
        log.info("Deleting sale return id={} for userId={}", id, userId);
        try {
            saleReturnService.deleteSaleReturn(id, userId);
            log.debug("Sale return deleted successfully: id={}", id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            log.error("Error deleting sale return id={} for userId={}", id, userId, e);
            return ResponseEntity.badRequest().build();
        }
    }
}

