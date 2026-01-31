package com.example.gstapp.service.transaction;

import com.example.gstapp.dto.purchase.PurchaseReturnDTO;
import com.example.gstapp.dto.transaction.PurchaseReturnItemDTO;
import com.example.gstapp.dto.transaction.PurchaseReturnRequestDTO;
import com.example.gstapp.dto.transaction.PurchaseReturnResponseDTO;
import com.example.gstapp.dto.transaction.PurchaseReturnItemResponseDTO;
import java.util.stream.Collectors;
import com.example.gstapp.model.transaction.PurchaseReturn;
import com.example.gstapp.model.transaction.PurchaseReturnItem;
import com.example.gstapp.model.purchase.Purchase;
import com.example.gstapp.model.inventory.Item;
import com.example.gstapp.model.inventory.Inventory;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.transaction.PurchaseReturnRepository;
import com.example.gstapp.repository.transaction.PurchaseRepository;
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
public class PurchaseReturnService {

    private final PurchaseReturnRepository purchaseReturnRepository;
    private final PurchaseRepository purchaseRepository;
    private final ItemRepository itemRepository;
    private final InventoryRepository inventoryRepository;
    private final UserRepository userRepository;

    @PersistenceContext
    private EntityManager entityManager;

    @Transactional
    public PurchaseReturnResponseDTO createPurchaseReturn(PurchaseReturnRequestDTO requestDTO) throws Exception {
        PurchaseReturnDTO dto = convertRequestToDTO(requestDTO);
        PurchaseReturn purchaseReturn = new PurchaseReturn();
        
        if (dto.getPurchaseInvoiceId() != null) {
            Optional<Purchase> purchaseOpt = purchaseRepository.findById(dto.getPurchaseInvoiceId());
            if (purchaseOpt.isPresent()) {
                Purchase purchase = purchaseOpt.get();
                purchaseReturn.setPurchaseInvoiceId(dto.getPurchaseInvoiceId());
                purchaseReturn.setInvoiceNo(purchase.getBillNo());
                purchaseReturn.setInvoiceDate(purchase.getPurchaseDate());
                
                if (dto.getCustomerName() == null || dto.getCustomerName().trim().isEmpty()) {
                    purchaseReturn.setCustomerName(purchase.getCustomer().getName());
                } else {
                    purchaseReturn.setCustomerName(dto.getCustomerName());
                }
                if (dto.getPhoneNumber() == null || dto.getPhoneNumber().trim().isEmpty()) {
                    purchaseReturn.setPhoneNumber(purchase.getCustomer().getPhone());
                } else {
                    purchaseReturn.setPhoneNumber(dto.getPhoneNumber());
                }
            } else {
                throw new Exception("Purchase Invoice not found with id: " + dto.getPurchaseInvoiceId());
            }
        } else {
            purchaseReturn.setCustomerName(dto.getCustomerName());
            purchaseReturn.setPhoneNumber(dto.getPhoneNumber());
        }

        if (dto.getInvoiceDate() != null) {
            purchaseReturn.setInvoiceDate(dto.getInvoiceDate());
        }
        if (dto.getInvoiceNo() != null) {
            purchaseReturn.setInvoiceNo(dto.getInvoiceNo());
        }

        String prefix = dto.getRefPrefix();
        if (prefix == null || prefix.trim().isEmpty()) {
            prefix = getDefaultPrefix();
        }

        String refNo = generateNextRefNo(dto.getUserId(), prefix);
        purchaseReturn.setRefNo(refNo);
        purchaseReturn.setRefPrefix(prefix);

        purchaseReturn.setAmount(dto.getAmount() != null ? dto.getAmount() : BigDecimal.ZERO);
        purchaseReturn.setReason(dto.getReason());
        purchaseReturn.setRefundStatus(dto.getRefundStatus() != null ? dto.getRefundStatus().toUpperCase() : "PENDING");
        purchaseReturn.setRefundAmount(dto.getRefundAmount() != null ? dto.getRefundAmount() : BigDecimal.ZERO);
        purchaseReturn.setDate(dto.getDate() != null ? dto.getDate() : java.time.LocalDate.now());
        purchaseReturn.setUserId(dto.getUserId());

        List<PurchaseReturnItem> returnItems = new ArrayList<>();
        BigDecimal totalAmount = BigDecimal.ZERO;

        User user = userRepository.findById(dto.getUserId())
                .orElseThrow(() -> new Exception("User not found with id: " + dto.getUserId()));

        Map<Long, Inventory> inventoryCache = new ConcurrentHashMap<>();

        if (dto.getItems() != null && !dto.getItems().isEmpty()) {
            for (PurchaseReturnItemDTO itemDTO : dto.getItems()) {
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

                PurchaseReturnItem item = new PurchaseReturnItem();
                item.setPurchaseReturn(purchaseReturn);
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
                returnItems.add(item);

                // DECREMENT stock from inventory for Purchase Return (sending back to supplier)
                decrementInventoryStock(user, dbItem, item.getQuantity(), inventoryCache);
            }
        }

        if (purchaseReturn.getAmount().compareTo(BigDecimal.ZERO) == 0) {
            purchaseReturn.setAmount(totalAmount);
        }

        purchaseReturn.setItems(returnItems);
        PurchaseReturn savedReturn = purchaseReturnRepository.save(purchaseReturn);

        return mapToResponseDTO(savedReturn);
    }

    public List<PurchaseReturnResponseDTO> getPurchaseReturnsByUser(Long userId) {
        return purchaseReturnRepository.findByUserId(userId).stream()
                .map(this::mapToResponseDTO)
                .collect(Collectors.toList());
    }

    public List<PurchaseReturnResponseDTO> getPurchaseReturnsByPurchaseInvoice(Long userId, Long purchaseInvoiceId) {
        return purchaseReturnRepository.findByUserIdAndPurchaseInvoiceId(userId, purchaseInvoiceId).stream()
                .map(this::mapToResponseDTO)
                .collect(Collectors.toList());
    }

    public Optional<PurchaseReturnResponseDTO> getPurchaseReturnById(Long id, Long userId) {
        Optional<PurchaseReturn> returnOpt = purchaseReturnRepository.findById(id);
        if (returnOpt.isPresent() && returnOpt.get().getUserId().equals(userId)) {
            return Optional.of(mapToResponseDTO(returnOpt.get()));
        }
        return Optional.empty();
    }

    @Transactional
    public PurchaseReturnResponseDTO updatePurchaseReturn(Long id, PurchaseReturnRequestDTO requestDTO) throws Exception {
        // Implementation for update would go here (omitted for brevity unless requested, focusing on create)
        // Would involve restoring stock for old items and decrementing for new items
        throw new Exception("Update not yet implemented");
    }

    @Transactional
    public void deletePurchaseReturn(Long id, Long userId) throws Exception {
        Optional<PurchaseReturn> returnOpt = purchaseReturnRepository.findById(id);
        if (returnOpt.isEmpty() || !returnOpt.get().getUserId().equals(userId)) {
            throw new Exception("Purchase Return not found or access denied");
        }

        PurchaseReturn purchaseReturn = returnOpt.get();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found with id: " + userId));

        // RESTORE stock (Increment) when deleting a purchase return
        for (PurchaseReturnItem item : purchaseReturn.getItems()) {
            if (item.getItemName() != null) {
                List<Item> existingDbItems = itemRepository.findByNameAndUser(item.getItemName(), user);
                Optional<Item> dbItem = existingDbItems.isEmpty() ? Optional.empty() : Optional.of(existingDbItems.get(0));
                dbItem.ifPresent(value -> incrementInventoryStock(user, value, item.getQuantity(), new ConcurrentHashMap<>()));
            }
        }

        purchaseReturnRepository.deleteById(id);
    }

    private PurchaseReturnResponseDTO mapToResponseDTO(PurchaseReturn purchaseReturn) {
        List<PurchaseReturnItemResponseDTO> items = purchaseReturn.getItems().stream()
                .map(item -> PurchaseReturnItemResponseDTO.builder()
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

        return PurchaseReturnResponseDTO.builder()
                .id(purchaseReturn.getId())
                .refNo(purchaseReturn.getRefNo())
                .refPrefix(purchaseReturn.getRefPrefix())
                .purchaseInvoiceId(purchaseReturn.getPurchaseInvoiceId())
                .customerName(purchaseReturn.getCustomerName())
                .phoneNumber(purchaseReturn.getPhoneNumber())
                .invoiceDate(purchaseReturn.getInvoiceDate())
                .invoiceNo(purchaseReturn.getInvoiceNo())
                .amount(purchaseReturn.getAmount())
                .reason(purchaseReturn.getReason())
                .refundStatus(purchaseReturn.getRefundStatus())
                .refundAmount(purchaseReturn.getRefundAmount())
                .date(purchaseReturn.getDate())
                .userId(purchaseReturn.getUserId())
                .items(items)
                .build();
    }

    private PurchaseReturnDTO convertRequestToDTO(PurchaseReturnRequestDTO requestDTO) {
        PurchaseReturnDTO dto = new PurchaseReturnDTO();
        dto.setPurchaseInvoiceId(requestDTO.getPurchaseInvoiceId());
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
            List<PurchaseReturnItemDTO> items = requestDTO.getItems().stream()
                    .map(item -> {
                        PurchaseReturnItemDTO itemDTO = new PurchaseReturnItemDTO();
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
        return "PR";
    }

    private String generateNextRefNo(Long userId, String prefix) {
        Optional<PurchaseReturn> lastReturn = purchaseReturnRepository.findTopByUserIdOrderByIdDesc(userId);
        
        long nextNumber = 1;
        if (lastReturn.isPresent()) {
            String lastRefNo = lastReturn.get().getRefNo();
            if (lastRefNo != null && !lastRefNo.isEmpty()) {
                try {
                    String numericPart = lastRefNo.replaceAll("[^0-9]", "");
                    if (!numericPart.isEmpty()) {
                        nextNumber = Long.parseLong(numericPart) + 1;
                    }
                } catch (Exception e) {
                    nextNumber = lastReturn.get().getId() + 1;
                }
            } else {
                nextNumber = lastReturn.get().getId() + 1;
            }
        }
        return prefix.trim().toUpperCase() + "-" + nextNumber;
    }

    // Helper for Inventory Decrement (Stock Reduced)
    private void decrementInventoryStock(
            User user,
            Item item,
            BigDecimal quantity,
            Map<Long, Inventory> inventoryCache
    ) {
        if (quantity == null || quantity.compareTo(BigDecimal.ZERO) <= 0) {
            return;
        }

        Inventory inventory = inventoryRepository.findByItemIdAndUser(item.getId(), user)
                .orElse(null);

        if (inventory != null) {
            int quantityToDeduct = quantity.setScale(0, RoundingMode.HALF_UP).intValue();
            int currentStock = Optional.ofNullable(inventory.getCurrentStock()).orElse(0);
            if (currentStock < quantityToDeduct) {
                // Allow going negative? Or zero? SaleReturnService sets to 0. 
                // But this is Purchase Return (giving back). 
                // We should probably allow negative or just zero.
                inventory.setCurrentStock(Math.max(0, currentStock - quantityToDeduct));
            } else {
                inventory.setCurrentStock(currentStock - quantityToDeduct);
            }
            inventory.setLastUpdated(new Date());
            inventoryRepository.save(inventory);
        }
    }

    // Helper for Inventory Increment (Restoring Stock on delete)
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
                .orElseGet(() -> {
                     Inventory newInv = new Inventory();
                     newInv.setItem(item);
                     newInv.setUser(user);
                     newInv.setCurrentStock(0);
                     newInv.setIsActive(true);
                     newInv.setLastUpdated(new Date());
                     return inventoryRepository.save(newInv);
                });

        int quantityToAdd = quantity.setScale(0, RoundingMode.HALF_UP).intValue();
        int currentStock = Optional.ofNullable(inventory.getCurrentStock()).orElse(0);
        inventory.setCurrentStock(currentStock + quantityToAdd);
        inventory.setLastUpdated(new Date());

        inventoryRepository.save(inventory);
    }
}
