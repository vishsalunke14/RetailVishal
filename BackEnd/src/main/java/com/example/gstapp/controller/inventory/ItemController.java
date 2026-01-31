package com.example.gstapp.controller.inventory;

import com.example.gstapp.dto.inventory.ItemRequestDTO;
import com.example.gstapp.dto.inventory.ItemResponseDTO;
import com.example.gstapp.service.inventory.ItemService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/v1/items")
@RequiredArgsConstructor
public class ItemController {

    private final ItemService itemService;

    // --- Get all items ---
    @GetMapping
    public List<ItemResponseDTO> getAllItems() {
        log.info("GET /api/v1/items - Fetching all items");
        List<ItemResponseDTO> items = itemService.getAllItems();
        log.debug("Found {} items", items.size());
        return items;
    }

    // --- Get item by ID ---
    @GetMapping("/{id}")
    public ResponseEntity<ItemResponseDTO> getItemById(@PathVariable Long id) {
        log.info("GET /api/v1/items/{} - Fetching item by ID", id);
        return itemService.getItemById(id)
                .map(item -> {
                    log.debug("Item found: {}", item.getName());
                    return ResponseEntity.ok(item);
                })
                .orElseGet(() -> {
                    log.warn("Item not found with ID: {}", id);
                    return ResponseEntity.notFound().build();
                });
    }

    // --- Create new item ---
    @PostMapping
    public ResponseEntity<ItemResponseDTO> createItem(@Valid @RequestBody ItemRequestDTO itemRequest) {
        log.info("POST /api/v1/items - Creating new item: {}", itemRequest.getName());
        
        // Check authentication context
        org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        if (auth != null) {
            log.debug("Authenticated user: {} with authorities: {}", auth.getName(), auth.getAuthorities());
        } else {
            log.warn("No authentication context found!");
        }
        
        // ✅ Optional: validate exclusive fields
        if (!isValidSalePriceRequest(itemRequest) || !isValidDiscountRequest(itemRequest)) {
            log.error("Validation failed for item request: {}", itemRequest.getName());
            return ResponseEntity.badRequest().build();
        }
        
        try {
            ItemResponseDTO created = itemService.createItem(itemRequest);
            log.info("Item created successfully with ID: {} and name: {}", created.getId(), created.getName());
            return ResponseEntity.ok(created);
        } catch (Exception e) {
            log.error("Error creating item: {}", e.getMessage(), e);
            return ResponseEntity.status(500).build();
        }
    }

    // --- Update existing item ---
    @PutMapping("/{id}")
    public ResponseEntity<ItemResponseDTO> updateItem(
            @PathVariable Long id,
            @Valid @RequestBody ItemRequestDTO itemRequest) {
        log.info("PUT /api/v1/items/{} - Updating item: {}", id, itemRequest.getName());
        if (!isValidSalePriceRequest(itemRequest) || !isValidDiscountRequest(itemRequest)) {
            log.error("Validation failed for item update request: {}", itemRequest.getName());
            return ResponseEntity.badRequest().build();
        }
        return itemService.updateItem(id, itemRequest)
                .map(item -> {
                    log.info("Item updated successfully with ID: {}", item.getId());
                    return ResponseEntity.ok(item);
                })
                .orElseGet(() -> {
                    log.warn("Item not found for update with ID: {}", id);
                    return ResponseEntity.notFound().build();
                });
    }

    // --- Delete item ---
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteItem(@PathVariable Long id) {
        log.info("DELETE /api/v1/items/{} - Deleting item", id);
        if (itemService.deleteItem(id)) {
            log.info("Item deleted successfully with ID: {}", id);
            return ResponseEntity.ok().build();
        }
        log.warn("Item not found for deletion with ID: {}", id);
        return ResponseEntity.notFound().build();
    }

    // --- Apply discount ---
    @PatchMapping("/{id}/discount")
    public ResponseEntity<ItemResponseDTO> applyDiscount(
            @PathVariable Long id,
            @RequestParam String type,
            @RequestParam BigDecimal value) {
        return itemService.applyDiscount(id, type, value)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // --- Update tax ---
    @PatchMapping("/{id}/tax")
    public ResponseEntity<ItemResponseDTO> updateTax(
            @PathVariable Long id,
            @RequestParam BigDecimal rate,
            @RequestParam String type) {
        return itemService.updateTax(id, rate, type)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // --- Bulk import items ---
    @PostMapping("/import")
    public ResponseEntity<List<ItemResponseDTO>> importItems(@RequestBody List<ItemRequestDTO> items) {
        log.info("POST /api/v1/items/import - Importing {} items", items.size());
        try {
            List<ItemResponseDTO> createdItems = itemService.importItems(items);
            log.info("Successfully imported {} items", createdItems.size());
            return ResponseEntity.ok(createdItems);
        } catch (Exception e) {
            log.error("Error importing items: {}", e.getMessage(), e);
            return ResponseEntity.status(500).build();
        }
    }

    // ✅ Helper validation methods
    private boolean isValidSalePriceRequest(ItemRequestDTO dto) {
        return dto.getSalePrice() != null && dto.getSalePriceMode() != null;
    }


    private boolean isValidDiscountRequest(ItemRequestDTO dto) {
    if ("AMOUNT".equalsIgnoreCase(dto.getDiscountType())) {
        return dto.getDiscountAmount() != null &&
               dto.getDiscountAmount().compareTo(BigDecimal.ZERO) > 0;
    } else if ("PERCENTAGE".equalsIgnoreCase(dto.getDiscountType())) {
        return dto.getDiscountPercentage() != null &&
               dto.getDiscountPercentage().compareTo(BigDecimal.ZERO) > 0;
    }
    return true; // allow no discount
}
}