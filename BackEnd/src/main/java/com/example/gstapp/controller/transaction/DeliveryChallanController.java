package com.example.gstapp.controller.transaction;

import com.example.gstapp.dto.transaction.DeliveryChallanRequestDTO;
import com.example.gstapp.dto.transaction.DeliveryChallanResponseDTO;
import com.example.gstapp.service.transaction.DeliveryChallanService;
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
@RequestMapping("/api/v1/delivery-challans")
@RequiredArgsConstructor
public class DeliveryChallanController {

    private final DeliveryChallanService deliveryChallanService;
    private final SecurityService securityService;

    @PostMapping
    public ResponseEntity<DeliveryChallanResponseDTO> createDeliveryChallan(@Valid @RequestBody DeliveryChallanRequestDTO requestDTO) {
        Long userId = securityService.getCurrentUserId();
        log.info("Creating delivery challan for userId={}", userId);
        try {
            requestDTO.setUserId(userId);
            DeliveryChallanResponseDTO created = deliveryChallanService.createDeliveryChallan(requestDTO);
            log.debug("Delivery challan created successfully: id={}", created.getId());
            return ResponseEntity.ok(created);
        } catch (Exception e) {
            log.error("Error creating delivery challan for userId={}", userId, e);
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/convert-from-sale-order/{saleOrderId}")
    public ResponseEntity<DeliveryChallanResponseDTO> convertFromSaleOrder(
            @PathVariable Long saleOrderId,
            @RequestBody(required = false) DeliveryChallanRequestDTO requestDTO) {
        try {
            DeliveryChallanResponseDTO created = deliveryChallanService.convertFromSaleOrder(saleOrderId, requestDTO);
            return ResponseEntity.ok(created);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping
    public ResponseEntity<List<DeliveryChallanResponseDTO>> getDeliveryChallansByUser() {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting delivery challans for userId={}", userId);
        List<DeliveryChallanResponseDTO> deliveryChallans = deliveryChallanService.getDeliveryChallansByUser(userId);
        return ResponseEntity.ok(deliveryChallans);
    }

    @GetMapping("/{id}")
    public ResponseEntity<DeliveryChallanResponseDTO> getDeliveryChallanById(@PathVariable Long id) {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting delivery challan id={} for userId={}", id, userId);
        Optional<DeliveryChallanResponseDTO> deliveryChallan = deliveryChallanService.getDeliveryChallanById(id, userId);
        if (deliveryChallan.isPresent()) {
            return ResponseEntity.ok(deliveryChallan.get());
        }
        log.warn("Delivery challan not found: id={}, userId={}", id, userId);
        return ResponseEntity.notFound().build();
    }

    @PutMapping("/{id}")
    public ResponseEntity<DeliveryChallanResponseDTO> updateDeliveryChallan(
            @PathVariable Long id,
            @Valid @RequestBody DeliveryChallanRequestDTO requestDTO) {
        Long userId = securityService.getCurrentUserId();
        log.info("Updating delivery challan id={} for userId={}", id, userId);
        try {
            requestDTO.setUserId(userId);
            DeliveryChallanResponseDTO updated = deliveryChallanService.updateDeliveryChallan(id, requestDTO);
            log.debug("Delivery challan updated successfully: id={}", id);
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            log.error("Error updating delivery challan id={} for userId={}", id, userId, e);
            return ResponseEntity.badRequest().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDeliveryChallan(@PathVariable Long id) {
        Long userId = securityService.getCurrentUserId();
        log.info("Deleting delivery challan id={} for userId={}", id, userId);
        try {
            deliveryChallanService.deleteDeliveryChallan(id, userId);
            log.debug("Delivery challan deleted successfully: id={}", id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            log.error("Error deleting delivery challan id={} for userId={}", id, userId, e);
            return ResponseEntity.badRequest().build();
        }
    }
}

