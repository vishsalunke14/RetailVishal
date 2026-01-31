package com.example.gstapp.controller.transaction;

import com.example.gstapp.dto.invoice.InvoiceResponse;
import com.example.gstapp.dto.transaction.SaleInvoiceRequestDTO;
import com.example.gstapp.dto.transaction.SaleInvoiceResponseDTO;
import com.example.gstapp.service.transaction.SaleInvoiceService;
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
@RequestMapping("/api/v1/sale-invoices")
@RequiredArgsConstructor
public class SaleInvoiceController {

    private final SaleInvoiceService saleInvoiceService;
    private final SecurityService securityService;

    @PostMapping
    public ResponseEntity<SaleInvoiceResponseDTO> createSaleInvoice(@Valid @RequestBody SaleInvoiceRequestDTO requestDTO) {
        Long userId = securityService.getCurrentUserId();
        log.info("Creating sale invoice for userId={}", userId);
        try {
            requestDTO.setUserId(userId);
            SaleInvoiceResponseDTO created = saleInvoiceService.createSaleInvoice(requestDTO);
            log.debug("Sale invoice created successfully: id={}", created.getId());
            return ResponseEntity.ok(created);
        } catch (Exception e) {
            log.error("Error creating sale invoice for userId={}", userId, e);
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/convert-from-delivery-challan/{deliveryChallanId}")
    public ResponseEntity<SaleInvoiceResponseDTO> convertFromDeliveryChallan(
            @PathVariable Long deliveryChallanId,
            @RequestBody(required = false) SaleInvoiceRequestDTO requestDTO) {
        try {
            SaleInvoiceResponseDTO created = saleInvoiceService.convertFromDeliveryChallan(deliveryChallanId, requestDTO);
            return ResponseEntity.ok(created);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping
    public ResponseEntity<List<SaleInvoiceResponseDTO>> getSaleInvoicesByUser() {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting sale invoices for userId={}", userId);
        List<SaleInvoiceResponseDTO> saleInvoices = saleInvoiceService.getSaleInvoicesByUser(userId);
        return ResponseEntity.ok(saleInvoices);
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<List<SaleInvoiceResponseDTO>> getSaleInvoicesByUserAndStatus(
            @PathVariable String status) {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting sale invoices for userId={}, status={}", userId, status);
        List<SaleInvoiceResponseDTO> saleInvoices = saleInvoiceService.getSaleInvoicesByUserAndStatus(userId, status);
        return ResponseEntity.ok(saleInvoices);
    }

    @GetMapping("/{id}")
    public ResponseEntity<SaleInvoiceResponseDTO> getSaleInvoiceById(@PathVariable Long id) {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting sale invoice id={} for userId={}", id, userId);
        Optional<SaleInvoiceResponseDTO> saleInvoice = saleInvoiceService.getSaleInvoiceById(id, userId);
        if (saleInvoice.isPresent()) {
            return ResponseEntity.ok(saleInvoice.get());
        }
        log.warn("Sale invoice not found: id={}, userId={}", id, userId);
        return ResponseEntity.notFound().build();
    }

    @PutMapping("/{id}")
    public ResponseEntity<SaleInvoiceResponseDTO> updateSaleInvoice(
            @PathVariable Long id,
            @Valid @RequestBody SaleInvoiceRequestDTO requestDTO) {
        Long userId = securityService.getCurrentUserId();
        log.info("Updating sale invoice id={} for userId={}", id, userId);
        try {
            requestDTO.setUserId(userId);
            SaleInvoiceResponseDTO updated = saleInvoiceService.updateSaleInvoice(id, requestDTO);
            log.debug("Sale invoice updated successfully: id={}", id);
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            log.error("Error updating sale invoice id={} for userId={}", id, userId, e);
            return ResponseEntity.badRequest().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSaleInvoice(@PathVariable Long id) {
        Long userId = securityService.getCurrentUserId();
        log.info("Deleting sale invoice id={} for userId={}", id, userId);
        try {
            saleInvoiceService.deleteSaleInvoice(id, userId);
            log.debug("Sale invoice deleted successfully: id={}", id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            log.error("Error deleting sale invoice id={} for userId={}", id, userId, e);
            return ResponseEntity.badRequest().build();
        }
    }
}

