package com.example.gstapp.service.transaction;

import com.example.gstapp.dto.transaction.SaleReturnDTO;
import com.example.gstapp.dto.transaction.SaleReturnItemDTO;
import com.example.gstapp.dto.transaction.SaleReturnRequestDTO;
import com.example.gstapp.dto.transaction.SaleReturnResponseDTO;
import com.example.gstapp.dto.transaction.SaleReturnItemResponseDTO;
import java.util.stream.Collectors;
import com.example.gstapp.model.transaction.SaleReturn;
import com.example.gstapp.model.transaction.SaleReturnItem;
import com.example.gstapp.model.transaction.SaleInvoice;
import com.example.gstapp.model.transaction.SaleInvoiceItem;
import com.example.gstapp.model.inventory.Item;
import com.example.gstapp.model.inventory.Inventory;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.transaction.SaleReturnRepository;
import com.example.gstapp.repository.transaction.SaleInvoiceRepository;
import com.example.gstapp.repository.inventory.ItemRepository;
import com.example.gstapp.repository.inventory.InventoryRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Date;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
public class SaleReturnService {

    private final SaleReturnRepository saleReturnRepository;
    private final SaleInvoiceRepository saleInvoiceRepository;
    private final ItemRepository itemRepository;
    private final InventoryRepository inventoryRepository;
    private final UserRepository userRepository;

    @PersistenceContext
    private EntityManager entityManager;

    @Transactional
    public SaleReturnResponseDTO createSaleReturn(SaleReturnRequestDTO requestDTO) throws Exception {
        SaleReturnDTO dto = convertRequestToDTO(requestDTO);
        SaleReturn saleReturn = new SaleReturn();
        if (dto.getSaleInvoiceId() != null) {
            Optional<SaleInvoice> saleInvoiceOpt = saleInvoiceRepository.findById(dto.getSaleInvoiceId());
            if (saleInvoiceOpt.isPresent()) {
                SaleInvoice saleInvoice = saleInvoiceOpt.get();
                saleReturn.setSaleInvoiceId(dto.getSaleInvoiceId());
                saleReturn.setInvoiceNo(saleInvoice.getRefNo());
                saleReturn.setInvoiceDate(saleInvoice.getDate());
                // Autopopulate customer details from invoice if not provided
                if (dto.getCustomerName() == null || dto.getCustomerName().trim().isEmpty()) {
                    saleReturn.setCustomerName(saleInvoice.getCustomerName());
                } else {
                    saleReturn.setCustomerName(dto.getCustomerName());
                }
                if (dto.getPhoneNumber() == null || dto.getPhoneNumber().trim().isEmpty()) {
                    saleReturn.setPhoneNumber(saleInvoice.getPhoneNumber());
                } else {
                    saleReturn.setPhoneNumber(dto.getPhoneNumber());
                }
            } else {
                throw new Exception("Sale Invoice not found with id: " + dto.getSaleInvoiceId());
            }
        } else {
            saleReturn.setCustomerName(dto.getCustomerName());
            saleReturn.setPhoneNumber(dto.getPhoneNumber());
        }

        if (dto.getInvoiceDate() != null) {
            saleReturn.setInvoiceDate(dto.getInvoiceDate());
        }
        if (dto.getInvoiceNo() != null) {
            saleReturn.setInvoiceNo(dto.getInvoiceNo());
        }

        String prefix = dto.getRefPrefix();
        if (prefix == null || prefix.trim().isEmpty()) {
            prefix = getDefaultPrefix(); // Default: "SR"
        }

        String refNo = generateNextRefNo(dto.getUserId(), prefix);
        saleReturn.setRefNo(refNo);
        saleReturn.setRefPrefix(prefix);

        saleReturn.setAmount(dto.getAmount() != null ? dto.getAmount() : BigDecimal.ZERO);
        saleReturn.setReason(dto.getReason());
        saleReturn.setRefundStatus(dto.getRefundStatus() != null ? dto.getRefundStatus().toUpperCase() : "PENDING");
        saleReturn.setRefundAmount(dto.getRefundAmount() != null ? dto.getRefundAmount() : BigDecimal.ZERO);
        saleReturn.setDate(dto.getDate() != null ? dto.getDate() : java.time.LocalDate.now());
        saleReturn.setUserId(dto.getUserId());

        List<SaleReturnItem> saleReturnItems = new ArrayList<>();
        BigDecimal totalAmount = BigDecimal.ZERO;

        // Get user for stock management
        User user = userRepository.findById(dto.getUserId())
                .orElseThrow(() -> new Exception("User not found with id: " + dto.getUserId()));

        Map<Long, Inventory> inventoryCache = new ConcurrentHashMap<>();

        // Process items and update invoice item returned quantities
        if (dto.getItems() != null && !dto.getItems().isEmpty()) {

            SaleInvoice originalInvoice = null;
            if (dto.getSaleInvoiceId() != null) {
                originalInvoice = saleInvoiceRepository.findById(dto.getSaleInvoiceId()).orElse(null);
                if (originalInvoice != null) {
                    originalInvoice.getItems().size();
                }
            }

            for (SaleReturnItemDTO itemDTO : dto.getItems()) {
                if (itemDTO.getItemName() == null || itemDTO.getItemName().trim().isEmpty()) {
                    throw new Exception("Item name must be provided");
                }

                List<Item> existingItems = itemRepository.findByNameAndUser(itemDTO.getItemName(), user);
                Item dbItem;
                if (!existingItems.isEmpty()) {
                    dbItem = existingItems.get(0);
                } else {
                    Item newItem = new Item();
                    newItem.setName(itemDTO.getItemName());
                    newItem.setUser(user);
                    dbItem = itemRepository.save(newItem);
                }

                SaleReturnItem item = new SaleReturnItem();
                item.setSaleReturn(saleReturn);
                item.setItemName(itemDTO.getItemName());
                item.setQuantity(itemDTO.getQuantity() != null ? itemDTO.getQuantity() : BigDecimal.ZERO);
                item.setUnit(itemDTO.getUnit());
                item.setRate(itemDTO.getRate() != null ? itemDTO.getRate() : BigDecimal.ZERO);
                item.setTaxIncluded(itemDTO.getTaxIncluded() != null ? itemDTO.getTaxIncluded() : false);
                item.setDescription(itemDTO.getDescription());
                item.setImage(itemDTO.getImage());
                item.setDocument(itemDTO.getDocument());
                
                // Calculate amount: rate * quantity
                BigDecimal itemAmount = item.getRate().multiply(item.getQuantity());
                item.setAmount(itemAmount);
                
                totalAmount = totalAmount.add(itemAmount);
                saleReturnItems.add(item);

                if (originalInvoice != null) {
                    updateInvoiceItemReturnedQuantity(originalInvoice, itemDTO.getItemName(), item.getQuantity());
                }

                incrementInventoryStock(user, dbItem, item.getQuantity(), inventoryCache);
            }
        }

        if (saleReturn.getAmount().compareTo(BigDecimal.ZERO) == 0) {
            saleReturn.setAmount(totalAmount);
        }

        saleReturn.setItems(saleReturnItems);
        SaleReturn savedSaleReturn = saleReturnRepository.save(saleReturn);

        return mapToResponseDTO(savedSaleReturn);
    }

    public List<SaleReturnResponseDTO> getSaleReturnsByUser(Long userId) {
        return saleReturnRepository.findByUserId(userId).stream()
                .map(this::mapToResponseDTO)
                .collect(Collectors.toList());
    }

    public List<SaleReturnResponseDTO> getSaleReturnsBySaleInvoice(Long userId, Long saleInvoiceId) {
        return saleReturnRepository.findByUserIdAndSaleInvoiceId(userId, saleInvoiceId).stream()
                .map(this::mapToResponseDTO)
                .collect(Collectors.toList());
    }

    public Optional<SaleReturnResponseDTO> getSaleReturnById(Long id, Long userId) {
        Optional<SaleReturn> saleReturnOpt = saleReturnRepository.findById(id);
        if (saleReturnOpt.isPresent() && saleReturnOpt.get().getUserId().equals(userId)) {
            return Optional.of(mapToResponseDTO(saleReturnOpt.get()));
        }
        return Optional.empty();
    }

    @Transactional
    public SaleReturnResponseDTO updateSaleReturn(Long id, SaleReturnRequestDTO requestDTO) throws Exception {
        SaleReturnDTO dto = convertRequestToDTO(requestDTO);
        Optional<SaleReturn> saleReturnOpt = saleReturnRepository.findById(id);
        if (saleReturnOpt.isEmpty()) {
            throw new Exception("Sale Return not found with id: " + id);
        }
        
        SaleReturn saleReturn = saleReturnOpt.get();
        if (!saleReturn.getUserId().equals(dto.getUserId())) {
            throw new Exception("Access denied: Sale Return belongs to userId " + saleReturn.getUserId() + 
                    " but request has userId " + dto.getUserId());
        }

        if (dto.getCustomerName() != null) {
            saleReturn.setCustomerName(dto.getCustomerName());
        }
        if (dto.getPhoneNumber() != null) {
            saleReturn.setPhoneNumber(dto.getPhoneNumber());
        }

        if (dto.getAmount() != null) {
            saleReturn.setAmount(dto.getAmount());
        }
        if (dto.getReason() != null) {
            saleReturn.setReason(dto.getReason());
        }
        if (dto.getRefundStatus() != null) {
            saleReturn.setRefundStatus(dto.getRefundStatus().toUpperCase());
        }
        if (dto.getRefundAmount() != null) {
            saleReturn.setRefundAmount(dto.getRefundAmount());
        }
        if (dto.getDate() != null) {
            saleReturn.setDate(dto.getDate());
        }
        if (dto.getInvoiceDate() != null) {
            saleReturn.setInvoiceDate(dto.getInvoiceDate());
        }
        if (dto.getInvoiceNo() != null) {
            saleReturn.setInvoiceNo(dto.getInvoiceNo());
        }

        // Get user for stock management
        User user = userRepository.findById(dto.getUserId())
                .orElseThrow(() -> new Exception("User not found with id: " + dto.getUserId()));

        SaleInvoice originalInvoice = null;
        if (saleReturn.getSaleInvoiceId() != null) {
            originalInvoice = saleInvoiceRepository.findById(saleReturn.getSaleInvoiceId()).orElse(null);
            if (originalInvoice != null) {
                originalInvoice.getItems().size();
            }
        }

        for (SaleReturnItem oldItem : saleReturn.getItems()) {
            if (oldItem.getItemName() != null) {
                List<Item> existingOldItems = itemRepository.findByNameAndUser(oldItem.getItemName(), user);
                Optional<Item> oldDbItem = existingOldItems.isEmpty() ? Optional.empty() : Optional.of(existingOldItems.get(0));
                oldDbItem.ifPresent(item -> decrementInventoryStock(user, item, oldItem.getQuantity()));
                // Restore invoice item returned quantity
                if (originalInvoice != null) {
                    restoreInvoiceItemReturnedQuantity(originalInvoice, oldItem.getItemName(), oldItem.getQuantity());
                }
            }
        }

        saleReturn.getItems().clear();
        BigDecimal totalAmount = BigDecimal.ZERO;

        Map<Long, Inventory> inventoryCache = new ConcurrentHashMap<>();

        if (dto.getItems() != null && !dto.getItems().isEmpty()) {
            for (SaleReturnItemDTO itemDTO : dto.getItems()) {
                if (itemDTO.getItemName() == null || itemDTO.getItemName().trim().isEmpty()) {
                    throw new Exception("Item name must be provided");
                }

                // Find or create item
                // Find or create item
                List<Item> existingItems = itemRepository.findByNameAndUser(itemDTO.getItemName(), user);
                Item dbItem;
                if (!existingItems.isEmpty()) {
                    dbItem = existingItems.get(0);
                } else {
                    Item newItem = new Item();
                    newItem.setName(itemDTO.getItemName());
                    newItem.setUser(user);
                    dbItem = itemRepository.save(newItem);
                }

                SaleReturnItem item = new SaleReturnItem();
                item.setSaleReturn(saleReturn);
                item.setItemName(itemDTO.getItemName());
                item.setQuantity(itemDTO.getQuantity() != null ? itemDTO.getQuantity() : BigDecimal.ZERO);
                item.setUnit(itemDTO.getUnit());
                item.setRate(itemDTO.getRate() != null ? itemDTO.getRate() : BigDecimal.ZERO);
                item.setTaxIncluded(itemDTO.getTaxIncluded() != null ? itemDTO.getTaxIncluded() : false);
                item.setDescription(itemDTO.getDescription());
                item.setImage(itemDTO.getImage());
                item.setDocument(itemDTO.getDocument());
                
                BigDecimal itemAmount = item.getRate().multiply(item.getQuantity());
                item.setAmount(itemAmount);
                totalAmount = totalAmount.add(itemAmount);
                
                saleReturn.getItems().add(item);

                if (originalInvoice != null) {
                    updateInvoiceItemReturnedQuantity(originalInvoice, itemDTO.getItemName(), item.getQuantity());
                }

                incrementInventoryStock(user, dbItem, item.getQuantity(), inventoryCache);
            }
        }

        if (saleReturn.getAmount().compareTo(BigDecimal.ZERO) == 0) {
            saleReturn.setAmount(totalAmount);
        }

        SaleReturn savedSaleReturn = saleReturnRepository.save(saleReturn);
        return mapToResponseDTO(savedSaleReturn);
    }

    @Transactional
    public void deleteSaleReturn(Long id, Long userId) throws Exception {
        Optional<SaleReturn> saleReturnOpt = saleReturnRepository.findById(id);
        if (saleReturnOpt.isEmpty() || !saleReturnOpt.get().getUserId().equals(userId)) {
            throw new Exception("Sale Return not found or access denied");
        }

        SaleReturn saleReturn = saleReturnOpt.get();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found with id: " + userId));

        SaleInvoice originalInvoice = null;
        if (saleReturn.getSaleInvoiceId() != null) {
            originalInvoice = saleInvoiceRepository.findById(saleReturn.getSaleInvoiceId()).orElse(null);
            if (originalInvoice != null) {
                originalInvoice.getItems().size(); // This triggers lazy loading
            }
        }

        for (SaleReturnItem item : saleReturn.getItems()) {
            if (item.getItemName() != null) {
                List<Item> existingDbItems = itemRepository.findByNameAndUser(item.getItemName(), user);
                Optional<Item> dbItem = existingDbItems.isEmpty() ? Optional.empty() : Optional.of(existingDbItems.get(0));
                dbItem.ifPresent(value -> decrementInventoryStock(user, value, item.getQuantity()));
                // Restore invoice item returned quantity
                if (originalInvoice != null) {
                    restoreInvoiceItemReturnedQuantity(originalInvoice, item.getItemName(), item.getQuantity());
                }
            }
        }

        saleReturnRepository.deleteById(id);
    }

    private SaleReturnResponseDTO mapToResponseDTO(SaleReturn saleReturn) {
        List<SaleReturnItemResponseDTO> items = saleReturn.getItems().stream()
                .map(item -> SaleReturnItemResponseDTO.builder()
                        .id(item.getId())
                        .itemName(item.getItemName())
                        .quantity(item.getQuantity())
                        .unit(item.getUnit())
                        .rate(item.getRate())
                        .taxIncluded(item.getTaxIncluded())
                        .amount(item.getAmount())
                        .description(item.getDescription())
                        .image(item.getImage())
                        .document(item.getDocument())
                        .build())
                .collect(Collectors.toList());

        return SaleReturnResponseDTO.builder()
                .id(saleReturn.getId())
                .refNo(saleReturn.getRefNo())
                .refPrefix(saleReturn.getRefPrefix())
                .saleInvoiceId(saleReturn.getSaleInvoiceId())
                .customerName(saleReturn.getCustomerName())
                .phoneNumber(saleReturn.getPhoneNumber())
                .invoiceDate(saleReturn.getInvoiceDate())
                .invoiceNo(saleReturn.getInvoiceNo())
                .amount(saleReturn.getAmount())
                .reason(saleReturn.getReason())
                .refundStatus(saleReturn.getRefundStatus())
                .refundAmount(saleReturn.getRefundAmount())
                .date(saleReturn.getDate())
                .userId(saleReturn.getUserId())
                .items(items)
                .build();
    }

    private SaleReturnDTO convertRequestToDTO(SaleReturnRequestDTO requestDTO) {
        SaleReturnDTO dto = new SaleReturnDTO();
        dto.setSaleInvoiceId(requestDTO.getSaleInvoiceId());
        dto.setCustomerName(requestDTO.getCustomerName());
        dto.setPhoneNumber(requestDTO.getPhoneNumber());
        dto.setInvoiceDate(requestDTO.getInvoiceDate());
        dto.setInvoiceNo(requestDTO.getInvoiceNo());
        dto.setRefPrefix(requestDTO.getRefPrefix());
        dto.setAmount(requestDTO.getAmount());
        dto.setReason(requestDTO.getReason());
        dto.setRefundStatus(requestDTO.getRefundStatus());
        dto.setRefundAmount(requestDTO.getRefundAmount());
        dto.setDate(requestDTO.getDate());
        dto.setUserId(requestDTO.getUserId());

        if (requestDTO.getItems() != null) {
            List<SaleReturnItemDTO> items = requestDTO.getItems().stream()
                    .map(item -> {
                        SaleReturnItemDTO itemDTO = new SaleReturnItemDTO();
                        itemDTO.setItemName(item.getItemName());
                        itemDTO.setQuantity(item.getQuantity());
                        itemDTO.setUnit(item.getUnit());
                        itemDTO.setRate(item.getRate());
                        itemDTO.setTaxIncluded(item.getTaxIncluded());
                        itemDTO.setDescription(item.getDescription());
                        itemDTO.setImage(item.getImage());
                        itemDTO.setDocument(item.getDocument());
                        return itemDTO;
                    })
                    .collect(Collectors.toList());
            dto.setItems(items);
        }

        return dto;
    }

    private String getDefaultPrefix() {
        return "SR";
    }

    private String generateNextRefNo(Long userId, String prefix) {
        Optional<SaleReturn> lastSaleReturn = saleReturnRepository.findTopByUserIdOrderByIdDesc(userId);
        
        long nextNumber = 1;
        if (lastSaleReturn.isPresent()) {
            String lastRefNo = lastSaleReturn.get().getRefNo();
            if (lastRefNo != null && !lastRefNo.isEmpty()) {
                try {
                    String numericPart = lastRefNo.replaceAll("[^0-9]", "");
                    if (!numericPart.isEmpty()) {
                        nextNumber = Long.parseLong(numericPart) + 1;
                    }
                } catch (Exception e) {
                    // If parsing fails, use ID-based increment
                    nextNumber = lastSaleReturn.get().getId() + 1;
                }
            } else {
                nextNumber = lastSaleReturn.get().getId() + 1;
            }
        }
        return prefix.trim().toUpperCase() + "-" + nextNumber;
    }

    private void incrementInventoryStock(
            User user,
            Item item,
            BigDecimal quantity,
            Map<Long, Inventory> inventoryCache
    ) {
        if (quantity == null || quantity.compareTo(BigDecimal.ZERO) <= 0) {
            return;
        }
        Inventory inventory = inventoryRepository.findByItemIdAndUser(item.getId(), user)
                .orElseGet(() -> findOrCreateInventory(user, item));

        int quantityToAdd = requireSaleUnits(quantity, item.getName());
        int currentStock = Optional.ofNullable(inventory.getCurrentStock()).orElse(0);
        int newStock = currentStock + quantityToAdd;
        
        inventory.setCurrentStock(newStock);
        inventory.setLastUpdated(new Date());

        Inventory savedInventory = inventoryRepository.save(inventory);

        entityManager.flush();

        inventoryCache.put(item.getId(), savedInventory);
        
        log.debug("Inventory updated: Item={}, ItemId={}, Added={}, OldStock={}, NewStock={}, InventoryId={}",
            item.getName(), item.getId(), quantityToAdd, currentStock, newStock, savedInventory.getId());
    }
    private void decrementInventoryStock(
            User user,
            Item item,
            BigDecimal quantity
    ) {
        if (quantity == null || quantity.compareTo(BigDecimal.ZERO) <= 0) {
            return;
        }

        Inventory inventory = inventoryRepository.findByItemIdAndUser(item.getId(), user)
                .orElse(null);

        if (inventory != null) {
            int quantityToDeduct = requireSaleUnits(quantity, item.getName());
            int currentStock = Optional.ofNullable(inventory.getCurrentStock()).orElse(0);
            if (currentStock < quantityToDeduct) {
                inventory.setCurrentStock(0);
            } else {
                inventory.setCurrentStock(currentStock - quantityToDeduct);
            }
            inventory.setLastUpdated(new Date());
            inventoryRepository.save(inventory);
        }
    }

    private Inventory findOrCreateInventory(User user, Item item) {
        Inventory inventory = inventoryRepository.findByItemIdAndUser(item.getId(), user)
                .orElse(null);
        
        if (inventory == null) {
            // Create inventory entry if it doesn't exist
            inventory = new Inventory();
            inventory.setItem(item);
            inventory.setUser(user);
            inventory.setCurrentStock(0);
            inventory.setIsActive(true);
            inventory.setLastUpdated(new Date());
            inventory = inventoryRepository.save(inventory);
        }
        
        return inventory;
    }

    private int requireSaleUnits(BigDecimal quantity, String itemName) {
        if (quantity == null) {
            throw new IllegalArgumentException("Quantity is required for item: " + itemName);
        }
        if (quantity.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Quantity must be greater than 0 for item: " + itemName);
        }
        try {
            return quantity.setScale(0, RoundingMode.UNNECESSARY).intValueExact();
        } catch (ArithmeticException ex) {
            throw new IllegalArgumentException("Quantity for item " + itemName + " must be a whole number");
        }
    }

    private void updateInvoiceItemReturnedQuantity(SaleInvoice invoice, String itemName, BigDecimal returnQuantity) {
        if (invoice == null || returnQuantity == null) {
            return;
        }

        SaleInvoice freshInvoice = saleInvoiceRepository.findById(invoice.getId())
                .orElseThrow(() -> new RuntimeException("Invoice not found: " + invoice.getId()));

        if (freshInvoice.getItems() == null || freshInvoice.getItems().isEmpty()) {
            log.warn("Invoice {} has no items", freshInvoice.getId());
            return;
        }

        freshInvoice.getItems().size();

        boolean itemFound = false;
        SaleInvoiceItem targetItem = null;
        
        for (SaleInvoiceItem invoiceItem : freshInvoice.getItems()) {
            if (invoiceItem.getItemName() != null && invoiceItem.getItemName().equals(itemName)) {
                itemFound = true;
                targetItem = invoiceItem;
                break;
            }
        }
        
        if (!itemFound) {
            log.warn("Item '{}' not found in invoice {}", itemName, freshInvoice.getId());
            return;
        }
        
        // Get current returned quantity (accumulate from all previous returns)
        BigDecimal currentReturned = targetItem.getReturnedQuantity() != null 
            ? targetItem.getReturnedQuantity() 
            : BigDecimal.ZERO;
        
        // Add new return quantity to existing returned quantity
        BigDecimal newReturned = currentReturned.add(returnQuantity);
        
        // Ensure returned quantity doesn't exceed original quantity
        if (newReturned.compareTo(targetItem.getQuantity()) > 0) {
            log.warn("Return quantity exceeds original for item '{}' in invoice {}. Capping at: {}",
                itemName, freshInvoice.getId(), targetItem.getQuantity());
            newReturned = targetItem.getQuantity();
        }
        
        // Update the item
        targetItem.setReturnedQuantity(newReturned);
        
        // Recalculate item amount based on net quantity (original - total returned)
        BigDecimal netQuantity = targetItem.getQuantity().subtract(newReturned);
        BigDecimal newAmount = targetItem.getRate().multiply(netQuantity);
        targetItem.setAmount(newAmount);
        
        log.debug("Invoice item updated: itemName={}, originalQty={}, returnedQty={}, netQty={}, newAmount={}",
            itemName, targetItem.getQuantity(), newReturned, netQuantity, newAmount);
        
        // Recalculate total invoice amount after updating all items
        BigDecimal totalAmount = BigDecimal.ZERO;
        for (SaleInvoiceItem invoiceItem : freshInvoice.getItems()) {
            totalAmount = totalAmount.add(invoiceItem.getAmount());
        }
        freshInvoice.setAmount(totalAmount);

        SaleInvoice savedInvoice = saleInvoiceRepository.save(freshInvoice);

        entityManager.flush();
        
        log.debug("Invoice saved: ID={}, Total Amount={}", savedInvoice.getId(), savedInvoice.getAmount());
    }

    private void restoreInvoiceItemReturnedQuantity(SaleInvoice invoice, String itemName, BigDecimal returnQuantity) {
        if (invoice == null || invoice.getItems() == null || returnQuantity == null) {
            return;
        }

        for (SaleInvoiceItem invoiceItem : invoice.getItems()) {
            if (invoiceItem.getItemName() != null && invoiceItem.getItemName().equals(itemName)) {
                BigDecimal currentReturned = invoiceItem.getReturnedQuantity() != null 
                    ? invoiceItem.getReturnedQuantity() 
                    : BigDecimal.ZERO;
                BigDecimal newReturned = currentReturned.subtract(returnQuantity);
                
                // Ensure returned quantity doesn't go below zero
                if (newReturned.compareTo(BigDecimal.ZERO) < 0) {
                    newReturned = BigDecimal.ZERO;
                }
                
                invoiceItem.setReturnedQuantity(newReturned);
                
                // Recalculate item amount based on net quantity (original - returned)
                BigDecimal netQuantity = invoiceItem.getQuantity().subtract(newReturned);
                BigDecimal newAmount = invoiceItem.getRate().multiply(netQuantity);
                invoiceItem.setAmount(newAmount);
                break;
            }
        }
        
        // Recalculate total invoice amount after updating all items
        if (invoice.getItems() != null) {
            BigDecimal totalAmount = BigDecimal.ZERO;
            for (SaleInvoiceItem invoiceItem : invoice.getItems()) {
                totalAmount = totalAmount.add(invoiceItem.getAmount());
            }
            invoice.setAmount(totalAmount);
            saleInvoiceRepository.save(invoice);
        }
    }
}

