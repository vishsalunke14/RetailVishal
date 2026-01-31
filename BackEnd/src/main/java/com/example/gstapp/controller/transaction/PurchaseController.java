package com.example.gstapp.controller.transaction;

import com.example.gstapp.dto.transaction.PurchaseDTO;
import com.example.gstapp.dto.transaction.PurchaseResponseDTO;
import com.example.gstapp.dto.transaction.CustomerResponseDTO;
import com.example.gstapp.dto.inventory.ItemResponseDTO;
import com.example.gstapp.service.transaction.PurchaseService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/purchases")
@RequiredArgsConstructor
@Slf4j
public class PurchaseController {

    private final PurchaseService purchaseService;

    @PostMapping
    public ResponseEntity<PurchaseResponseDTO> createPurchase(@RequestBody PurchaseDTO dto) {
        if (dto.getSupplier() != null) {
            log.info("Customer id :{}",dto.getSupplier().getId());
            log.info("Customer Name: {}", dto.getSupplier().getName());
            log.info("Customer Phone: {}", dto.getSupplier().getPhone());
            log.info("Customer GSTIN: {}", dto.getSupplier().getGstin());
            log.info("Customer Email: {}", dto.getSupplier().getEmail());
            log.info("Customer Address: {}", dto.getSupplier().getAddress());
        } else {
            log.warn("Customer data is NULL");
        }

        if (dto.getItems() != null && !dto.getItems().isEmpty()) {
            log.info("Number of items: {}", dto.getItems().size());
            dto.getItems().forEach(item -> {
                log.info("id: {} | Item: {} | Qty: {} | Price: {} | Tax: {} | HSN: {}",
                        item.getId(),
                        item.getName(),
                        item.getQuantity(),
                        item.getPurchasePrice(),
                        item.getTaxRate(),
                        item.getHsnSacCode());
            });
        } else {
            log.warn("Items list is empty or NULL");
        }

        PurchaseResponseDTO response = purchaseService.createPurchase(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<List<PurchaseResponseDTO>> getAllPurchases() {
        return ResponseEntity.ok(purchaseService.getAllPurchases());
    }

    @GetMapping("/{id}")
    public ResponseEntity<PurchaseResponseDTO> getPurchaseById(@PathVariable Long id) {
        return ResponseEntity.ok(purchaseService.getPurchaseById(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePurchase(@PathVariable Long id) {
        purchaseService.deletePurchase(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/customers/search")
    public ResponseEntity<List<CustomerResponseDTO>> searchCustomers(@RequestParam(required = false) String query) {
        return ResponseEntity.ok(purchaseService.searchCustomers(query));
    }

    @GetMapping("/items/search")
    public ResponseEntity<List<ItemResponseDTO>> searchItems(@RequestParam(required = false) String query) {
        return ResponseEntity.ok(purchaseService.searchItems(query));
    }
}
