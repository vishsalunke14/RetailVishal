package com.example.gstapp.controller.purchase;

import com.example.gstapp.dto.purchase.*;
import com.example.gstapp.service.purchase.PurchaseOrderService;
import com.example.gstapp.service.authentication.SecurityService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/v1/purchase-orders")
@RequiredArgsConstructor
public class PurchaseOrderController {

	    private final PurchaseOrderService poService;
	    private final SecurityService securityService;

	    //create item /api/v1/purchase-orders
	    @PostMapping
	    public ResponseEntity<PurchaseOrderResponseDTO> createOrder(@Valid @RequestBody PurchaseOrderRequestDTO requestDTO) {
	        Long userId = securityService.getCurrentUserId();
	        log.info("Creating purchase order for userId={}, supplierId={}", userId, requestDTO.getSupplierId());
	        
	        // Set userId from JWT token (override any value in request for security)
	        requestDTO.setUserId(userId);
	        
	        PurchaseOrderResponseDTO created = poService.createPurchaseOrder(requestDTO);
	        log.debug("Purchase order created successfully: id={}", created.getId());
	        return ResponseEntity.ok(created);
	    }

	    // list item /api/v1/purchase-orders
	    @GetMapping
	    public ResponseEntity<List<PurchaseOrderResponseDTO>> getOrdersByUser() {
	        Long userId = securityService.getCurrentUserId();
	        log.info("Getting purchase orders for userId={}", userId);
	        List<PurchaseOrderResponseDTO> orders = poService.getOrdersByUser(userId);
	        return ResponseEntity.ok(orders);
	    }

	    // get purchase order by id
	    @GetMapping("/{id}")
	    public ResponseEntity<PurchaseOrderResponseDTO> getOrderById(@PathVariable Long id) {
	        Long userId = securityService.getCurrentUserId();
	        log.info("Getting purchase order id={} for userId={}", id, userId);
	        PurchaseOrderResponseDTO order = poService.getOrderById(id, userId);
	        return ResponseEntity.ok(order);
	    }

	    // update purchase order
	    @PutMapping("/{id}")
	    public ResponseEntity<PurchaseOrderResponseDTO> updateOrder(
	            @PathVariable Long id,
	            @Valid @RequestBody PurchaseOrderRequestDTO requestDTO) {
	        Long userId = securityService.getCurrentUserId();
	        log.info("Updating purchase order id={} for userId={}", id, userId);
	        requestDTO.setUserId(userId);
	        PurchaseOrderResponseDTO updated = poService.updateOrder(id, userId, requestDTO);
	        return ResponseEntity.ok(updated);
	    }

	    // delete purchase order
	    @DeleteMapping("/{id}")
	    public ResponseEntity<?> deleteOrder(@PathVariable Long id) {
	        Long userId = securityService.getCurrentUserId();
	        log.info("Deleting purchase order id={} for userId={}", id, userId);
	        poService.deleteOrder(id, userId);
	        return ResponseEntity.ok().build();
	    }

}
