package com.example.gstapp.controller.inventory;

import com.example.gstapp.dto.inventory.LowStockDTO;
import com.example.gstapp.dto.inventory.ItemWiseProfitLossDTO;
import com.example.gstapp.dto.inventory.ItemDetailsDTO;
import com.example.gstapp.dto.inventory.StockTransactionsDto;
import com.example.gstapp.dto.inventory.HomePageDTO;
import com.example.gstapp.dto.inventory.InventoryRequestDTO;
import com.example.gstapp.dto.inventory.InventoryResponseDTO;
import jakarta.validation.Valid;
import com.example.gstapp.service.inventory.InventoryService;
import com.example.gstapp.service.authentication.SecurityService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/v1/inventory")
@RequiredArgsConstructor
public class InventoryController {

    private final InventoryService inventoryService;
    private final SecurityService securityService;

    @PostMapping("/add")
    public ResponseEntity<InventoryResponseDTO> addItemWithInventory(@Valid @RequestBody InventoryRequestDTO requestDTO) {
        Long userId = securityService.getCurrentUserId();
        requestDTO.setUserId(userId);
        return ResponseEntity.ok(inventoryService.addItemWithInventory(requestDTO));
    }

    @PostMapping("/add-existing")
    public ResponseEntity<InventoryResponseDTO> addExistingItem(@Valid @RequestBody InventoryRequestDTO requestDTO) {
        Long userId = securityService.getCurrentUserId();
        requestDTO.setUserId(userId);
        return ResponseEntity.ok(inventoryService.addExistingItemToInventory(requestDTO));
    }

    // Update stock (sale/purchase)
    @PostMapping("/update")
    public ResponseEntity<InventoryResponseDTO> updateStock(@Valid @RequestBody InventoryRequestDTO requestDTO) {
        Long userId = securityService.getCurrentUserId();
        requestDTO.setUserId(userId);
        return ResponseEntity.ok(inventoryService.updateStock(requestDTO));
    }

    // Get all inventory for a user (home page)
    @GetMapping
    public ResponseEntity<List<InventoryResponseDTO>> getInventory() {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting inventory for userId={}", userId);
        return ResponseEntity.ok(inventoryService.getInventoryByUser(userId));
    }

    // Update active/inactive status for a user's inventory item
    @PostMapping("/status")
    public ResponseEntity<InventoryResponseDTO> updateInventoryStatus(
            @RequestParam Long itemId,
            @RequestParam boolean isActive) {
        Long userId = securityService.getCurrentUserId();
        log.info("Updating inventory status for userId={}, itemId={}, isActive={}", userId, itemId, isActive);
        return ResponseEntity.ok(inventoryService.updateInventoryStatus(userId, itemId, isActive));
    }

    // Update inventory fields (minStockQuantity, reorderLevel, itemLocation, etc.)
    @PutMapping("/update-fields")
    public ResponseEntity<InventoryResponseDTO> updateInventoryFields(
            @Valid @RequestBody InventoryRequestDTO requestDTO) {
        Long userId = securityService.getCurrentUserId();
        requestDTO.setUserId(userId);
        log.info("Updating inventory fields for userId={}, itemId={}", userId, requestDTO.getItemId());
        return ResponseEntity.ok(inventoryService.updateInventoryFields(requestDTO));
    }

    // Low stock alerts
    @GetMapping("/low-stock")
    public ResponseEntity<List<LowStockDTO>> getLowStock() {
        Long userId = securityService.getCurrentUserId();
        log.info("GET /api/v1/inventory/low-stock - Getting low stock alerts for userId={}", userId);
        List<LowStockDTO> lowStockItems = inventoryService.getLowStockAlerts(userId);
        log.info("Found {} low stock items for userId={}", lowStockItems.size(), userId);
        return ResponseEntity.ok(lowStockItems);
    }

    // Reorder suggestions
    @GetMapping("/reorder")
    public ResponseEntity<List<LowStockDTO>> getReorder() {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting reorder suggestions for userId={}", userId);
        return ResponseEntity.ok(inventoryService.getReorderSuggestions(userId));
    }

    // Home page items
    @GetMapping("/home")
    public ResponseEntity<List<HomePageDTO>> getHomePageItems() {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting home page items for userId={}", userId);
        return ResponseEntity.ok(inventoryService.getHomePageItems(userId));
    }

    // Item-wise Profit & Loss
    @GetMapping("/item-wise-pnl")
    public ResponseEntity<List<ItemWiseProfitLossDTO>> getItemWiseProfitLoss(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        Long userId = securityService.getCurrentUserId();
        LocalDate start = startDate != null ? LocalDate.parse(startDate) : null;
        LocalDate end = endDate != null ? LocalDate.parse(endDate) : null;
        log.info("Getting item-wise P&L for userId={}, startDate={}, endDate={}", userId, start, end);
        return ResponseEntity.ok(inventoryService.getItemWiseProfitLoss(userId, start, end));
    }

    // Item Details Report
    @GetMapping("/item-details")
    public ResponseEntity<List<ItemDetailsDTO>> getItemDetails(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) String itemName) {
        Long userId = securityService.getCurrentUserId();
        LocalDate start = startDate != null ? LocalDate.parse(startDate) : null;
        LocalDate end = endDate != null ? LocalDate.parse(endDate) : null;
        log.info("Getting item details for userId={}, startDate={}, endDate={}, itemName={}",
                userId, start, end, itemName);
        return ResponseEntity.ok(inventoryService.getItemDetails(userId, start, end, itemName));
    }

    @GetMapping("/stock-transactions")
    public ResponseEntity<List<StockTransactionsDto>> getStockTrnasctions(@RequestParam Long itemId) {
        log.info("GET /api/v1/inventory/stock-transactions for itemId={}", itemId);
        return ResponseEntity.ok(inventoryService.getTransactionsInfoForItemAndUser(itemId));
    }

}
