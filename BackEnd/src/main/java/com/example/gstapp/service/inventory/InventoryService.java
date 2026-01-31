package com.example.gstapp.service.inventory;

import com.example.gstapp.dto.inventory.ExistingInventoryDTO;
import com.example.gstapp.dto.inventory.InventoryDTO;
import com.example.gstapp.dto.inventory.InventoryRequestDTO;
import com.example.gstapp.dto.inventory.InventoryResponseDTO;
import com.example.gstapp.dto.inventory.InventoryUpdateDTO;
import com.example.gstapp.dto.inventory.ItemDetailsDTO;
import com.example.gstapp.dto.inventory.ItemWiseProfitLossDTO;
import com.example.gstapp.dto.inventory.HomePageDTO;
import com.example.gstapp.dto.inventory.LowStockDTO;
import com.example.gstapp.dto.inventory.StockTransactionsDto;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.model.inventory.Category;
import com.example.gstapp.model.inventory.Inventory;
import com.example.gstapp.model.inventory.Item;
import com.example.gstapp.model.invoice.Invoice;
import com.example.gstapp.model.invoice.InvoiceItem;
import com.example.gstapp.model.purchase.PurchaseOrderItem;
import com.example.gstapp.repository.inventory.InventoryRepository;
import com.example.gstapp.repository.inventory.ItemRepository;
import com.example.gstapp.repository.inventory.CategoryRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import com.example.gstapp.repository.invoice.InvoiceRepository;
import com.example.gstapp.repository.invoice.InvoiceItemRepository;
import com.example.gstapp.repository.purchase.PurchaseOrderItemRepository;
import com.example.gstapp.service.authentication.SecurityService;
import com.example.gstapp.service.notification.NotificationService;
import com.example.gstapp.dto.notification.NotificationRequestDTO;
import com.example.gstapp.repository.notification.NotificationRepository;
import com.example.gstapp.service.inventory.HsnMasterService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.sql.Date;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class InventoryService {

    private final SecurityService securityService;

    private final InventoryRepository inventoryRepository;
    private final ItemRepository itemRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final InvoiceRepository invoiceRepository;
    private final InvoiceItemRepository invoiceItemRepository;
    private final PurchaseOrderItemRepository purchaseOrderItemRepository;
    private final NotificationService notificationService;
    private final NotificationRepository notificationRepository;
    private final HsnMasterService hsnMasterService;

    /**
     * Add an item with optional inventory
     */
    @Transactional
    public InventoryResponseDTO addItemWithInventory(InventoryRequestDTO requestDTO) {
        InventoryDTO dto = convertRequestToDTO(requestDTO);
        // 1️⃣ Fetch User
        User user = userRepository.findById(dto.getUserId())
                .orElseThrow(() -> new RuntimeException("User not found"));

        // 2️⃣ Create Item with all fields
        Item item = new Item();
        item.setName(dto.getItemName());
        item.setCode(dto.getItemCode());
        item.setUser(user);
        item.setCategory(resolveCategory(dto.getCategory(), user));
        item.setHsnSacCode(dto.getHsnSacCode());
        item.setExpiryDate(dto.getExpiryDate());
        item.setPurchasePrice(dto.getPurchasePrice() != null ? dto.getPurchasePrice() : BigDecimal.ZERO);
        item.setMaximumRetailPrice(dto.getMaximumRetailPrice());

        // Sale price handling
        if (dto.getSalePrice() != null) {
            item.setSalePrice(dto.getSalePrice());
            if (dto.getSalePriceMode() != null &&
                    (dto.getSalePriceMode().equalsIgnoreCase("WITH_TAX") ||
                            dto.getSalePriceMode().equalsIgnoreCase("WITHOUT_TAX"))) {
                item.setSalePriceMode(dto.getSalePriceMode());
            } else {
                item.setSalePriceMode("WITHOUT_TAX");
            }
        } else {
            item.setSalePrice(BigDecimal.ZERO);
            item.setSalePriceMode("WITHOUT_TAX");
        }

        // Tax fields - Auto-populate from HSN Master if HSN code is provided
        BigDecimal taxRate = dto.getTaxRate();
        if (dto.getHsnSacCode() != null && !dto.getHsnSacCode().trim().isEmpty()) {
            // Try to get tax rate from HSN Master table
            BigDecimal masterTaxRate = hsnMasterService.getTaxRateByHsnCode(dto.getHsnSacCode());
            if (masterTaxRate != null) {
                // Use tax rate from master table if found
                taxRate = masterTaxRate;
            }
        }
        // If tax rate is still null or zero, use the one from request (if provided)
        item.setTaxRate(taxRate != null ? taxRate : BigDecimal.ZERO);
        item.setTaxType(dto.getTaxType());

        // Discount fields
        if ("AMOUNT".equalsIgnoreCase(dto.getDiscountType())) {
            item.setDiscountAmount(dto.getDiscountAmount() != null ? dto.getDiscountAmount() : BigDecimal.ZERO);
            item.setDiscountPercentage(BigDecimal.ZERO);
        } else if ("PERCENTAGE".equalsIgnoreCase(dto.getDiscountType())) {
            item.setDiscountPercentage(dto.getDiscountPercentage() != null ? dto.getDiscountPercentage() : BigDecimal.ZERO);
            item.setDiscountAmount(BigDecimal.ZERO);
        } else {
            item.setDiscountAmount(BigDecimal.ZERO);
            item.setDiscountPercentage(BigDecimal.ZERO);
        }
        item.setDiscountType(dto.getDiscountType());

        // Unit fields
        item.setPrimaryUnit(dto.getPrimaryUnit());
        item.setSecondaryUnit(dto.getSecondaryUnit());
        item.setQuantity(dto.getQuantity() != null ? dto.getQuantity() : 1);

        itemRepository.save(item);

        // 3️⃣ Create Inventory linked to Item
        Inventory inventory = new Inventory();
        inventory.setItem(item);
        inventory.setOpeningStock(dto.getOpeningStock() != null ? dto.getOpeningStock() : 0);
        inventory.setCurrentStock(dto.getOpeningStock() != null ? dto.getOpeningStock() : 0);
        inventory.setAsOfDate(dto.getAsOfDate() != null ? dto.getAsOfDate() : LocalDate.now());
        inventory.setMinStockQuantity(dto.getMinStockQuantity());
        inventory.setReorderLevel(dto.getReorderLevel());
        inventory.setItemLocation(dto.getItemLocation());
        inventory.setIsActive(dto.getIsActive() != null ? dto.getIsActive() : true);
        inventory.setUser(user);

        inventoryRepository.save(inventory);

        // Check if initial stock is low and create notification
        if (inventory.getCurrentStock() != null && inventory.getMinStockQuantity() != null) {
            checkAndCreateLowStockNotification(inventory, Integer.MAX_VALUE, inventory.getCurrentStock());
        }

        // 4️⃣ Return DTO with prices
        return mapToResponseDTO(inventory);
    }

    @Transactional
    public InventoryResponseDTO addExistingItemToInventory(InventoryRequestDTO requestDTO) {
        ExistingInventoryDTO dto = convertRequestToExistingDTO(requestDTO);
        User user = userRepository.findById(dto.getUserId())
                .orElseThrow(() -> new RuntimeException("User not found"));

        Item item = itemRepository.findById(dto.getItemId())
                .orElseThrow(() -> new RuntimeException("Item not found"));

        // Check if inventory already exists for this user & item
        Inventory inventory = inventoryRepository.findByItemIdAndUser(dto.getItemId(), user)
                .orElse(new Inventory());

        inventory.setItem(item);
        inventory.setUser(user);
        inventory.setOpeningStock(dto.getOpeningStock() != null ? dto.getOpeningStock() : 0);
        inventory.setCurrentStock(dto.getCurrentStock() != null ? dto.getCurrentStock() : dto.getOpeningStock());
        inventory.setMinStockQuantity(dto.getMinStockQuantity());
        inventory.setReorderLevel(dto.getReorderLevel());
        inventory.setItemLocation(dto.getItemLocation());
        inventory.setIsActive(dto.getIsActive() != null ? dto.getIsActive() : true);
        inventory.setAsOfDate(java.time.LocalDate.now());

        inventoryRepository.save(inventory);
        
        // Check if initial stock is low and create notification
        if (inventory.getCurrentStock() != null && inventory.getMinStockQuantity() != null) {
            checkAndCreateLowStockNotification(inventory, Integer.MAX_VALUE, inventory.getCurrentStock());
        }
        
        return mapToResponseDTO(inventory);
    }

    /**
     * Fetch inventory for a user
     */

    public List<InventoryResponseDTO> getInventoryByUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return inventoryRepository.findByUser(user).stream()
                .map(this::mapToResponseDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public InventoryResponseDTO updateStock(InventoryRequestDTO requestDTO) {
        InventoryUpdateDTO dto = convertRequestToUpdateDTO(requestDTO);
        return updateStock(dto.getItemId(), dto.getQuantity(), dto.getUserId(), dto.isSale());
    }

    public InventoryResponseDTO updateStock(Long itemId, Integer quantity, Long userId, boolean isSale) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        Inventory inventory = inventoryRepository.findByItemIdAndUser(itemId, user)
                .orElseThrow(() -> new RuntimeException("Inventory not found"));

        int previousStock = inventory.getCurrentStock();
        int currentStock = previousStock;
        
        if (isSale) {
            if (currentStock < quantity) {
                throw new RuntimeException("Not enough stock");
            }
            currentStock = currentStock - quantity;
            inventory.setCurrentStock(currentStock);
        } else {
            currentStock = currentStock + quantity;
            inventory.setCurrentStock(currentStock);
        }

        inventory.setLastUpdated(java.sql.Date.valueOf(LocalDate.now())); // Fix: set Date, not BigDecimal

        inventoryRepository.save(inventory);

        // Check if stock became low after update and create notification
        checkAndCreateLowStockNotification(inventory, previousStock, currentStock);

        return mapToResponseDTO(inventory);
    }

    /**
     * Check if stock became low after update and create notification
     * Only creates notification if:
     * 1. Stock is now low (currentStock <= minStockQuantity)
     * 2. Stock wasn't low before (previousStock > minStockQuantity) OR previousStock was null
     */
    private void checkAndCreateLowStockNotification(Inventory inventory, int previousStock, int currentStock) {
        try {
            Integer minStockQuantity = inventory.getMinStockQuantity();
            
            // Only create notification if minStockQuantity is set
            if (minStockQuantity == null) {
                return;
            }

            // Check if stock is now low
            boolean isNowLow = currentStock <= minStockQuantity;
            
            // Check if stock wasn't low before (to avoid duplicate notifications)
            boolean wasNotLowBefore = previousStock > minStockQuantity;

            // Create notification only if stock just became low
            if (isNowLow && wasNotLowBefore) {
                String itemName = inventory.getItem() != null ? inventory.getItem().getName() : "Item";
                
                NotificationRequestDTO notificationRequest = NotificationRequestDTO.builder()
                        .title("Stock Alert")
                        .message(String.format("Item \"%s\" is low in stock. Current: %d, Minimum: %d", 
                                itemName, currentStock, minStockQuantity))
                        .notificationType("stock_alert")
                        .iconName("warning-outline")
                        .iconColor("#FF9800")
                        .relatedEntityId(inventory.getItem() != null ? inventory.getItem().getId() : null)
                        .relatedEntityType("item")
                        .build();

                notificationService.createNotification(inventory.getUser().getId(), notificationRequest);
            }
        } catch (Exception e) {
            // Log error but don't fail the stock update
            log.error("Error creating low stock notification for inventory id: {}", inventory.getId(), e);
        }
    }

    /**
     * Update active/inactive status for an inventory entry of a user and item
     */
    @Transactional
    public InventoryResponseDTO updateInventoryStatus(Long userId, Long itemId, boolean isActive) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        Inventory inventory = inventoryRepository.findByItemIdAndUser(itemId, user)
                .orElseThrow(() -> new RuntimeException("Inventory not found"));
        inventory.setIsActive(isActive);
        inventory.setLastUpdated(new Date(System.currentTimeMillis()));
        inventoryRepository.save(inventory);
        return mapToResponseDTO(inventory);
    }

    /**
     * Update inventory fields (minStockQuantity, reorderLevel, itemLocation, etc.)
     * This method updates the specified fields, allowing null values to be set explicitly
     */
    @Transactional
    public InventoryResponseDTO updateInventoryFields(InventoryRequestDTO requestDTO) {
        User user = userRepository.findById(requestDTO.getUserId())
                .orElseThrow(() -> new RuntimeException("User not found"));
        Inventory inventory = inventoryRepository.findByItemIdAndUser(requestDTO.getItemId(), user)
                .orElseThrow(() -> new RuntimeException("Inventory not found"));

        // Update fields - always update if provided in request (including null values)
        // Since this is a dedicated update endpoint, we update all provided fields
        inventory.setMinStockQuantity(requestDTO.getMinStockQuantity());
        inventory.setReorderLevel(requestDTO.getReorderLevel());
        inventory.setItemLocation(requestDTO.getItemLocation());
        if (requestDTO.getIsActive() != null) {
            inventory.setIsActive(requestDTO.getIsActive());
        }

        inventory.setLastUpdated(new Date(System.currentTimeMillis()));
        inventoryRepository.save(inventory);
        return mapToResponseDTO(inventory);
    }

    public List<LowStockDTO> getLowStockAlerts(Long userId) {
        log.info("getLowStockAlerts called for userId={}", userId);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        List<Inventory> lowStockInventories = inventoryRepository.findByUser(user).stream()
                .filter(Inventory::isLowStock)
                .collect(Collectors.toList());
        
        log.info("Found {} low stock inventories for userId={}", lowStockInventories.size(), userId);
        
        // Create notifications for low stock items (avoid duplicates by checking recent notifications)
        int notificationsCreated = 0;
        for (Inventory inventory : lowStockInventories) {
            try {
                boolean created = createLowStockNotificationIfNeeded(inventory);
                if (created) {
                    notificationsCreated++;
                }
            } catch (Exception e) {
                log.warn("Failed to create notification for low stock item id: {}", inventory.getId(), e);
            }
        }
        
        log.info("Created {} new notifications for low stock items (userId={})", notificationsCreated, userId);
        
        return lowStockInventories.stream()
                .map(inv -> new LowStockDTO(inv.getItem().getId(), inv.getItem().getName(),
                        inv.getCurrentStock(), inv.getMinStockQuantity()))
                .collect(Collectors.toList());
    }
    
    /**
     * Create a low stock notification if one doesn't already exist recently (within last 24 hours)
     * @return true if notification was created, false otherwise
     */
    private boolean createLowStockNotificationIfNeeded(Inventory inventory) {
        if (inventory.getMinStockQuantity() == null || inventory.getItem() == null) {
            log.info("Skipping low stock notification (missing data) - minStockQuantity={}, item={}",
                    inventory.getMinStockQuantity(),
                    inventory.getItem() != null ? inventory.getItem().getName() : "null");
            return false;
        }
        
        try {
            Long itemId = inventory.getItem().getId();
            Long userId = inventory.getUser().getId();
            Integer currentStock = inventory.getCurrentStock();
            Integer minStockQuantity = inventory.getMinStockQuantity();
            
            log.info("Low stock check - itemId={}, userId={}, currentStock={}, minStockQuantity={}",
                    itemId, userId, currentStock, minStockQuantity);
            
            // Check if a notification already exists for this item in the last 24 hours
            List<com.example.gstapp.model.notification.Notification> recentNotifications = 
                notificationRepository.findByUser_IdOrderByCreatedAtDesc(userId).stream()
                    .filter(n -> "stock_alert".equals(n.getNotificationType()))
                    .filter(n -> itemId.equals(n.getRelatedEntityId()))
                    .filter(n -> n.getCreatedAt().isAfter(java.time.LocalDateTime.now().minusHours(24)))
                    .collect(Collectors.toList());
            
            log.info("Recent low stock notifications found for itemId={}: {}", itemId, recentNotifications.size());
            
            // If no recent notification exists, create one
            if (recentNotifications.isEmpty()) {
                String itemName = inventory.getItem().getName();
                
                NotificationRequestDTO notificationRequest = NotificationRequestDTO.builder()
                        .title("Stock Alert")
                        .message(String.format("Item \"%s\" is low in stock. Current: %d, Minimum: %d", 
                                itemName, currentStock, minStockQuantity))
                        .notificationType("stock_alert")
                        .iconName("warning-outline")
                        .iconColor("#FF9800")
                        .relatedEntityId(itemId)
                        .relatedEntityType("item")
                        .build();
                
                notificationService.createNotification(userId, notificationRequest);
                log.info("✅ Created low stock notification for item: {} (itemId={}, userId={})", itemName, itemId, userId);
                return true;
            } else {
                log.info("Skipping notification creation - recent notification already exists for itemId={}", itemId);
                return false;
            }
        } catch (Exception e) {
            log.error("❌ Error checking/creating low stock notification for inventory id: {}", inventory.getId(), e);
            return false;
        }
    }

    public List<LowStockDTO> getReorderSuggestions(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return inventoryRepository.findByUser(user).stream()
                .filter(Inventory::needsReorder)
                .map(inv -> new LowStockDTO(inv.getItem().getId(), inv.getItem().getName(),
                        inv.getCurrentStock(), inv.getReorderLevel()))
                .collect(Collectors.toList());
    }

    public List<HomePageDTO> getHomePageItems(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("User not found with ID: " + userId));

        return inventoryRepository.findByUser(user).stream()
                .map(inv -> new HomePageDTO(
                        inv.getItem().getName(),
                        inv.getItem().getSalePrice() != null ? inv.getItem().getSalePrice() : BigDecimal.ZERO,
                        inv.getItem().getPurchasePrice() != null ? inv.getItem().getPurchasePrice() : BigDecimal.ZERO,
                        inv.getCurrentStock() != null ? inv.getCurrentStock() : 0
                ))
                .collect(Collectors.toList());
    }

    /**
     * Calculate item-wise profit/loss for a user
     * Profit/Loss = (Sale Price * Quantity Sold) - (Purchase Price * Quantity Sold)
     */
    public List<ItemWiseProfitLossDTO> getItemWiseProfitLoss(Long userId, LocalDate startDate, LocalDate endDate) {
        userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("User not found"));

        // Get all invoice items for the user within date range (more efficient query)
        List<InvoiceItem> invoiceItems = invoiceItemRepository.findByUserIdAndDateRange(userId, startDate, endDate);

        // Map to store aggregated data by item
        Map<Long, ItemWiseProfitLossDTO> profitLossMap = new HashMap<>();

        // Process all invoice items
        for (InvoiceItem invoiceItem : invoiceItems) {
            Item item = invoiceItem.getItem();
            Long itemId = item.getId();

            BigDecimal quantity = invoiceItem.getQuantity() != null ? invoiceItem.getQuantity() : BigDecimal.ZERO;
            BigDecimal salePrice = invoiceItem.getPrice() != null ? invoiceItem.getPrice() : BigDecimal.ZERO;
            BigDecimal purchasePrice = item.getPurchasePrice() != null ? item.getPurchasePrice() : BigDecimal.ZERO;

            // Calculate revenue and cost
            BigDecimal revenue = salePrice.multiply(quantity);
            BigDecimal cost = purchasePrice.multiply(quantity);
            BigDecimal profitLoss = revenue.subtract(cost);

            // Aggregate by item
            ItemWiseProfitLossDTO dto = profitLossMap.getOrDefault(itemId,
                    new ItemWiseProfitLossDTO(itemId, item.getName(), BigDecimal.ZERO,
                            BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO));

            dto.setTotalRevenue(dto.getTotalRevenue().add(revenue));
            dto.setTotalCost(dto.getTotalCost().add(cost));
            dto.setTotalQuantitySold(dto.getTotalQuantitySold().add(quantity));
            dto.setProfitLoss(dto.getProfitLoss().add(profitLoss));

            profitLossMap.put(itemId, dto);
        }

        return profitLossMap.values().stream()
                .sorted((a, b) -> b.getProfitLoss().compareTo(a.getProfitLoss())) // Sort by profit/loss descending
                .collect(Collectors.toList());
    }

    /**
     * Get item details report with sale qty, purchase qty, adjust qty, and closing qty
     * Grouped by date and item
     */
    public List<ItemDetailsDTO> getItemDetails(Long userId, LocalDate startDate, LocalDate endDate, String itemName) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("User not found"));

        // Get invoice items (sales)
        List<InvoiceItem> invoiceItems = invoiceItemRepository.findByUserIdAndDateRange(userId, startDate, endDate);

        // Get purchase order items (purchases)
        List<PurchaseOrderItem> purchaseItems = purchaseOrderItemRepository.findByUserIdAndDateRange(userId, startDate, endDate);

        // Map to store data by date and item
        Map<String, ItemDetailsDTO> detailsMap = new HashMap<>();

        // Process invoice items (sales)
        for (InvoiceItem invoiceItem : invoiceItems) {
            Item item = invoiceItem.getItem();
            if (itemName != null && !itemName.isEmpty() &&
                    !item.getName().toLowerCase().contains(itemName.toLowerCase())) {
                continue; // Filter by item name
            }

            LocalDate date = invoiceItem.getInvoice().getDate();
            String key = date.toString() + "_" + item.getId();

            ItemDetailsDTO dto = detailsMap.getOrDefault(key,
                    new ItemDetailsDTO(date, item.getId(), item.getName()));

            BigDecimal qty = invoiceItem.getQuantity() != null ? invoiceItem.getQuantity() : BigDecimal.ZERO;
            dto.setSaleQty(dto.getSaleQty().add(qty));

            detailsMap.put(key, dto);
        }

        // Process purchase order items (purchases)
        for (PurchaseOrderItem purchaseItem : purchaseItems) {
            Item item = purchaseItem.getItem();
            if (itemName != null && !itemName.isEmpty() &&
                    !item.getName().toLowerCase().contains(itemName.toLowerCase())) {
                continue; // Filter by item name
            }

            LocalDate date = purchaseItem.getPurchaseOrder().getDueDate() != null
                    ? purchaseItem.getPurchaseOrder().getDueDate()
                    : LocalDate.now();

            String key = date + "_" + item.getId();

            ItemDetailsDTO dto = detailsMap.getOrDefault(key,
                    new ItemDetailsDTO(date, item.getId(), item.getName()));

            BigDecimal qty = purchaseItem.getQuantity() != null ? purchaseItem.getQuantity() : BigDecimal.ZERO;
            dto.setPurchaseQty(dto.getPurchaseQty().add(qty));

            detailsMap.put(key, dto);
        }

        // Calculate closing qty (cumulative: opening + purchase - sale - adjust)
        // For simplicity, we'll use opening stock from inventory if available
        Map<Long, BigDecimal> openingStockMap = new HashMap<>();
        List<Inventory> inventories = inventoryRepository.findByUser(user);
        for (Inventory inv : inventories) {
            if (inv.getItem() != null) {
                int openingStock = inv.getOpeningStock() != null ? inv.getOpeningStock() : 0;
                openingStockMap.put(inv.getItem().getId(), BigDecimal.valueOf(openingStock));
            }
        }

        // Sort by date and calculate closing qty
        List<ItemDetailsDTO> result = detailsMap.values().stream()
                .sorted(Comparator.comparing(ItemDetailsDTO::getDate).thenComparing(ItemDetailsDTO::getItemName))
                .collect(Collectors.toList());

        // Calculate cumulative closing qty per item
        Map<Long, BigDecimal> runningStock = new HashMap<>();
        for (ItemDetailsDTO dto : result) {
            Long itemId = dto.getItemId();
            BigDecimal opening = openingStockMap.getOrDefault(itemId, BigDecimal.ZERO);
            BigDecimal currentStock = runningStock.getOrDefault(itemId, opening);

            // Update stock: + purchase - sale - adjust
            currentStock = currentStock.add(dto.getPurchaseQty())
                    .subtract(dto.getSaleQty())
                    .subtract(dto.getAdjustQty());

            dto.setClosingQty(currentStock);
            runningStock.put(itemId, currentStock);
        }

        return result;
    }

    public List<StockTransactionsDto> getTransactionsInfoForItemAndUser(Long itemId) {
        Long userId = securityService.getCurrentUserId();

        List<Invoice> invoices = invoiceRepository.findAllByUser_Id(userId)
                .stream()
                .filter(inv -> inv.getItems().stream()
                        .anyMatch(item -> item.getItem().getId().equals(itemId)))
                .toList();


        return new ArrayList<>(
                mapTransactionsToDtos(
                        invoices,
                        Invoice::getInvoiceNumber,
                        "SALE",
                        Invoice::getDate,
                        inv -> inv.getItems().stream()
                                .filter(item -> item.getItem().getId().equals(itemId))
                                .map(InvoiceItem::getQuantity) // Assuming getQuantity returns int/long
                                .reduce(BigDecimal.ZERO, BigDecimal::add),
                        Invoice::getGrandTotal
                ));
    }

    /**
     * Resolve category by name (create if it doesn't exist)
     */
    private Category resolveCategory(String name, User user) {
        if (name == null || name.isBlank()) {
            return null;
        }

        return categoryRepository.findByUserAndNameIgnoreCase(user, name.trim())
                .orElseGet(() -> {
                    Category c = new Category();
                    c.setName(name.trim());
                    c.setUser(user);
                    return categoryRepository.save(c);
                });
    }

    /**
     * Mapper (Entity -> ResponseDTO)
     */
    private InventoryResponseDTO mapToResponseDTO(Inventory inventory) {
        return InventoryResponseDTO.builder()
                .id(inventory.getId())
                .itemId(inventory.getItem().getId())
                .itemName(inventory.getItem().getName())
                .itemCode(inventory.getItem().getCode())
                .openingStock(inventory.getOpeningStock())
                .currentStock(inventory.getCurrentStock())
                .asOfDate(inventory.getAsOfDate())
                .minStockQuantity(inventory.getMinStockQuantity())
                .reorderLevel(inventory.getReorderLevel())
                .itemLocation(inventory.getItemLocation())
                .isActive(inventory.getIsActive())
                .userId(inventory.getUser().getId())
                .createdDate(inventory.getCreatedDate())
                .lastUpdated(inventory.getLastUpdated())
                .salePrice(inventory.getItem().getSalePrice())
                .purchasePrice(inventory.getItem().getPurchasePrice())
                .expiryDate(inventory.getItem().getExpiryDate())
                .category(inventory.getItem().getCategory() != null ? inventory.getItem().getCategory().getName() : null)
                .hsnSacCode(inventory.getItem().getHsnSacCode())
                .maximumRetailPrice(inventory.getItem().getMaximumRetailPrice())
                .salePriceMode(inventory.getItem().getSalePriceMode())
                .taxRate(inventory.getItem().getTaxRate())
                .taxType(inventory.getItem().getTaxType())
                .discountAmount(inventory.getItem().getDiscountAmount())
                .discountPercentage(inventory.getItem().getDiscountPercentage())
                .discountType(inventory.getItem().getDiscountType())
                .primaryUnit(inventory.getItem().getPrimaryUnit())
                .secondaryUnit(inventory.getItem().getSecondaryUnit())
                .quantity(inventory.getItem().getQuantity())
                .build();
    }

    /**
     * Convert RequestDTO to internal DTO for addItemWithInventory
     */
    private InventoryDTO convertRequestToDTO(InventoryRequestDTO requestDTO) {
        InventoryDTO dto = new InventoryDTO();
        dto.setUserId(requestDTO.getUserId());
        dto.setItemName(requestDTO.getItemName());
        dto.setItemCode(requestDTO.getItemCode());
        dto.setCategory(requestDTO.getCategory());
        dto.setHsnSacCode(requestDTO.getHsnSacCode());
        dto.setExpiryDate(requestDTO.getExpiryDate());
        dto.setPurchasePrice(requestDTO.getPurchasePrice());
        dto.setMaximumRetailPrice(requestDTO.getMaximumRetailPrice());
        dto.setSalePrice(requestDTO.getSalePrice());
        dto.setSalePriceMode(requestDTO.getSalePriceMode());
        dto.setTaxRate(requestDTO.getTaxRate());
        dto.setTaxType(requestDTO.getTaxType());
        dto.setDiscountAmount(requestDTO.getDiscountAmount());
        dto.setDiscountPercentage(requestDTO.getDiscountPercentage());
        dto.setDiscountType(requestDTO.getDiscountType());
        dto.setPrimaryUnit(requestDTO.getPrimaryUnit());
        dto.setSecondaryUnit(requestDTO.getSecondaryUnit());
        dto.setQuantity(requestDTO.getQuantity());
        dto.setOpeningStock(requestDTO.getOpeningStock());
        dto.setAsOfDate(requestDTO.getAsOfDate());
        dto.setMinStockQuantity(requestDTO.getMinStockQuantity());
        dto.setReorderLevel(requestDTO.getReorderLevel());
        dto.setItemLocation(requestDTO.getItemLocation());
        dto.setIsActive(requestDTO.getIsActive());
        return dto;
    }

    /**
     * Convert RequestDTO to ExistingInventoryDTO
     */
    private ExistingInventoryDTO convertRequestToExistingDTO(InventoryRequestDTO requestDTO) {
        ExistingInventoryDTO dto = new ExistingInventoryDTO();
        dto.setUserId(requestDTO.getUserId());
        dto.setItemId(requestDTO.getItemId());
        dto.setOpeningStock(requestDTO.getOpeningStock());
        dto.setCurrentStock(requestDTO.getCurrentStock());
        dto.setMinStockQuantity(requestDTO.getMinStockQuantity());
        dto.setReorderLevel(requestDTO.getReorderLevel());
        dto.setItemLocation(requestDTO.getItemLocation());
        dto.setIsActive(requestDTO.getIsActive());
        return dto;
    }

    /**
     * Convert RequestDTO to InventoryUpdateDTO
     */
    private InventoryUpdateDTO convertRequestToUpdateDTO(InventoryRequestDTO requestDTO) {
        InventoryUpdateDTO dto = new InventoryUpdateDTO();
        dto.setUserId(requestDTO.getUserId());
        dto.setItemId(requestDTO.getItemId());
        dto.setQuantity(requestDTO.getQuantity());
        dto.setIsSale(requestDTO.getIsSale() != null ? requestDTO.getIsSale() : false);
        return dto;
    }

    private <T> List<StockTransactionsDto> mapTransactionsToDtos(
            List<T> list,
            Function<T, String> idMapper,
            String paymentType,
            Function<T, LocalDate> dateMapper,
            Function<T, BigDecimal> quantityMapper,
            Function<T, BigDecimal> amountMapper
    ) {
        return list.stream()
                .map(item -> {
                    new StockTransactionsDto();
                    return StockTransactionsDto.builder()
                            .id(idMapper.apply(item))
                            .type(paymentType)
                            .date(dateMapper.apply(item))
                            .quantity(quantityMapper.apply(item))
                            .amount(amountMapper.apply(item))
                            .build();
                })
                .toList();
    }

    /**
     * Scheduled job to scan all users' inventory and create low stock notifications.
     * Runs at a fixed delay configurable via:
     *   inventory.lowstock.scan-interval-ms (default: 10 minutes)
     */
    @Scheduled(fixedDelayString = "${inventory.lowstock.scan-interval-ms:120000}")
    @Transactional
    public void scheduledLowStockScan() {
        try {
            List<User> users = userRepository.findAll();
            log.info("Running scheduled low stock scan for {} users", users.size());

            for (User user : users) {
                try {
                    getLowStockAlerts(user.getId());
                } catch (Exception e) {
                    log.error("Error processing low stock scan for userId={}", user.getId(), e);
                }
            }

            log.info("Scheduled low stock scan completed");
        } catch (Exception e) {
            log.error("Error during scheduled low stock scan", e);
        }
    }
}
