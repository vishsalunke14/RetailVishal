package com.example.gstapp.controller.transaction;

import com.example.gstapp.dto.transaction.SaleOrderRequestDTO;
import com.example.gstapp.dto.transaction.SaleOrderResponseDTO;
import com.example.gstapp.service.transaction.SaleOrderService;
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
@RequestMapping("/api/v1/sale-orders")
@RequiredArgsConstructor
public class SaleOrderController {

    private final SaleOrderService saleOrderService;
    private final SecurityService securityService;

    @PostMapping
    public ResponseEntity<SaleOrderResponseDTO> createSaleOrder(@Valid @RequestBody SaleOrderRequestDTO requestDTO) {
        Long userId = securityService.getCurrentUserId();
        log.info("Creating sale order for userId={}", userId);
        try {
            requestDTO.setUserId(userId);
            SaleOrderResponseDTO created = saleOrderService.createSaleOrder(requestDTO);
            log.debug("Sale order created successfully: id={}", created.getId());
            return ResponseEntity.ok(created);
        } catch (Exception e) {
            log.error("Error creating sale order for userId={}", userId, e);
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/convert-from-quotation/{quotationId}")
    public ResponseEntity<SaleOrderResponseDTO> convertFromQuotation(
            @PathVariable Long quotationId,
            @RequestBody(required = false) SaleOrderRequestDTO requestDTO) {
        try {
            SaleOrderResponseDTO created = saleOrderService.convertFromQuotation(quotationId, requestDTO);
            return ResponseEntity.ok(created);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping
    public ResponseEntity<List<SaleOrderResponseDTO>> getSaleOrdersByUser() {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting sale orders for userId={}", userId);
        List<SaleOrderResponseDTO> saleOrders = saleOrderService.getSaleOrdersByUser(userId);
        return ResponseEntity.ok(saleOrders);
    }

    @GetMapping("/{id}")
    public ResponseEntity<SaleOrderResponseDTO> getSaleOrderById(@PathVariable Long id) {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting sale order id={} for userId={}", id, userId);
        Optional<SaleOrderResponseDTO> saleOrder = saleOrderService.getSaleOrderById(id, userId);
        if (saleOrder.isPresent()) {
            return ResponseEntity.ok(saleOrder.get());
        }
        log.warn("Sale order not found: id={}, userId={}", id, userId);
        return ResponseEntity.notFound().build();
    }

    @PutMapping("/{id}")
    public ResponseEntity<SaleOrderResponseDTO> updateSaleOrder(
            @PathVariable Long id,
            @Valid @RequestBody SaleOrderRequestDTO requestDTO) {
        Long userId = securityService.getCurrentUserId();
        log.info("Updating sale order id={} for userId={}", id, userId);
        try {
            requestDTO.setUserId(userId);
            SaleOrderResponseDTO updated = saleOrderService.updateSaleOrder(id, requestDTO);
            log.debug("Sale order updated successfully: id={}", id);
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            log.error("Error updating sale order id={} for userId={}", id, userId, e);
            return ResponseEntity.badRequest().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSaleOrder(@PathVariable Long id) {
        Long userId = securityService.getCurrentUserId();
        log.info("Deleting sale order id={} for userId={}", id, userId);
        try {
            saleOrderService.deleteSaleOrder(id, userId);
            log.debug("Sale order deleted successfully: id={}", id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            log.error("Error deleting sale order id={} for userId={}", id, userId, e);
            return ResponseEntity.badRequest().build();
        }
    }
}

