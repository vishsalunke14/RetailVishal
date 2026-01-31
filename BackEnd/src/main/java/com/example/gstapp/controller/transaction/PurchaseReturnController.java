package com.example.gstapp.controller.transaction;

import com.example.gstapp.dto.transaction.PurchaseReturnRequestDTO;
import com.example.gstapp.dto.transaction.PurchaseReturnResponseDTO;
import com.example.gstapp.service.transaction.PurchaseReturnService;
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
@RequestMapping("/api/v1/purchase-returns")
@RequiredArgsConstructor
public class PurchaseReturnController {

    private final PurchaseReturnService purchaseReturnService;
    private final SecurityService securityService;

    @PostMapping
    public ResponseEntity<PurchaseReturnResponseDTO> createPurchaseReturn(@Valid @RequestBody PurchaseReturnRequestDTO requestDTO) {
        Long userId = securityService.getCurrentUserId();
        log.info("Creating purchase return for userId={}", userId);
        try {
            requestDTO.setUserId(userId);
            PurchaseReturnResponseDTO created = purchaseReturnService.createPurchaseReturn(requestDTO);
            log.debug("Purchase return created successfully: id={}", created.getId());
            return ResponseEntity.ok(created);
        } catch (Exception e) {
            log.error("Error creating purchase return for userId={}", userId, e);
            return ResponseEntity.badRequest().build();
        }
    }
    
    @GetMapping
    public ResponseEntity<List<PurchaseReturnResponseDTO>> getPurchaseReturnsByUser() {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting purchase returns for userId={}", userId);
        List<PurchaseReturnResponseDTO> purchaseReturns = purchaseReturnService.getPurchaseReturnsByUser(userId);
        return ResponseEntity.ok(purchaseReturns);
    }

    @GetMapping("/purchase-invoice/{purchaseInvoiceId}")
    public ResponseEntity<List<PurchaseReturnResponseDTO>> getPurchaseReturnsByPurchaseInvoice(
            @PathVariable Long purchaseInvoiceId) {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting purchase returns for userId={}, purchaseInvoiceId={}", userId, purchaseInvoiceId);
        List<PurchaseReturnResponseDTO> purchaseReturns = purchaseReturnService.getPurchaseReturnsByPurchaseInvoice(userId, purchaseInvoiceId);
        return ResponseEntity.ok(purchaseReturns);
    }

    @GetMapping("/{id}")
    public ResponseEntity<PurchaseReturnResponseDTO> getPurchaseReturnById(@PathVariable Long id) {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting purchase return id={} for userId={}", id, userId);
        Optional<PurchaseReturnResponseDTO> purchaseReturn = purchaseReturnService.getPurchaseReturnById(id, userId);
        return purchaseReturn.map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePurchaseReturn(@PathVariable Long id) {
        Long userId = securityService.getCurrentUserId();
        log.info("Deleting purchase return id={} for userId={}", id, userId);
        try {
            purchaseReturnService.deletePurchaseReturn(id, userId);
            log.debug("Purchase return deleted successfully: id={}", id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            log.error("Error deleting purchase return id={} for userId={}", id, userId, e);
            return ResponseEntity.badRequest().build();
        }
    }
}
