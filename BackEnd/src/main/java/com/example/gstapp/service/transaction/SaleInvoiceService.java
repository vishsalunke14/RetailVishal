package com.example.gstapp.service.transaction;

import com.example.gstapp.dto.transaction.SaleInvoiceDTO;
import com.example.gstapp.dto.transaction.SaleInvoiceItemDTO;
import com.example.gstapp.dto.transaction.SaleInvoiceRequestDTO;
import com.example.gstapp.dto.transaction.SaleInvoiceResponseDTO;
import com.example.gstapp.dto.transaction.SaleInvoiceItemRequestDTO;
import com.example.gstapp.dto.transaction.SaleInvoiceItemResponseDTO;
import com.example.gstapp.model.transaction.SaleInvoice;
import com.example.gstapp.model.transaction.SaleInvoiceItem;
import com.example.gstapp.model.transaction.DeliveryChallan;
import com.example.gstapp.model.inventory.Item;
import com.example.gstapp.model.inventory.Inventory;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.transaction.SaleInvoiceRepository;
import com.example.gstapp.repository.transaction.DeliveryChallanRepository;
import com.example.gstapp.repository.inventory.ItemRepository;
import com.example.gstapp.repository.inventory.InventoryRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Date;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
@RequiredArgsConstructor
public class SaleInvoiceService {

    private final SaleInvoiceRepository saleInvoiceRepository;
    private final DeliveryChallanRepository deliveryChallanRepository;
    private final ItemRepository itemRepository;
    private final InventoryRepository inventoryRepository;
    private final UserRepository userRepository;

    @Transactional
    public SaleInvoiceResponseDTO createSaleInvoice(SaleInvoiceRequestDTO requestDTO) throws Exception {
        SaleInvoiceDTO dto = convertRequestToDTO(requestDTO);
        SaleInvoice saleInvoice = new SaleInvoice();
        
        // Set status (CASH or CREDIT)
        String status = dto.getStatus() != null ? dto.getStatus().toUpperCase() : "CASH";
        saleInvoice.setStatus(status);

        // Set customer information
        saleInvoice.setCustomerName(dto.getCustomerName());
        saleInvoice.setPhoneNumber(dto.getPhoneNumber());

        // Set delivery challan ID if provided
        saleInvoice.setDeliveryChallanId(dto.getDeliveryChallanId());

        // Auto-generate prefix if not provided
        String prefix = dto.getRefPrefix();
        if (prefix == null || prefix.trim().isEmpty()) {
            prefix = getDefaultPrefix(); // Default: "SI"
        }
        
        // Generate reference number with prefix
        String refNo = generateNextRefNo(dto.getUserId(), prefix);
        saleInvoice.setRefNo(refNo);
        saleInvoice.setRefPrefix(prefix);

        saleInvoice.setAmount(dto.getAmount() != null ? dto.getAmount() : BigDecimal.ZERO);
        saleInvoice.setPaymentType(dto.getPaymentType());
        saleInvoice.setStateOfSupply(dto.getStateOfSupply());
        saleInvoice.setDescription(dto.getDescription());
        saleInvoice.setImage(dto.getImage());
        saleInvoice.setDate(dto.getDate());
        saleInvoice.setDueDate(dto.getDueDate());
        saleInvoice.setUserId(dto.getUserId());

        // Handle payment fields based on status
        if ("CREDIT".equals(status)) {
            // For CREDIT: set receivedAmount and calculate balanceDue
            saleInvoice.setReceivedAmount(dto.getReceivedAmount() != null ? dto.getReceivedAmount() : BigDecimal.ZERO);
            BigDecimal balanceDue = saleInvoice.getAmount().subtract(saleInvoice.getReceivedAmount());
            saleInvoice.setBalanceDue(balanceDue.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : balanceDue);
        } else {
            // For CASH: no receivedAmount or balanceDue
            saleInvoice.setReceivedAmount(BigDecimal.ZERO);
            saleInvoice.setBalanceDue(BigDecimal.ZERO);
        }

        List<SaleInvoiceItem> saleInvoiceItems = new ArrayList<>();
        BigDecimal totalAmount = BigDecimal.ZERO;

        // Get user for stock management
        User user = userRepository.findById(dto.getUserId())
                .orElseThrow(() -> new Exception("User not found with id: " + dto.getUserId()));

        // Cache for inventory to avoid multiple database calls
        Map<Long, Inventory> inventoryCache = new ConcurrentHashMap<>();

        // Process items
        if (dto.getItems() != null && !dto.getItems().isEmpty()) {
            for (SaleInvoiceItemDTO itemDTO : dto.getItems()) {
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

                SaleInvoiceItem item = new SaleInvoiceItem();
                item.setSaleInvoice(saleInvoice);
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
                saleInvoiceItems.add(item);

                // Decrement stock in Inventory table (Sale Invoice affects stock according to transaction table)
                decrementInventoryStock(user, dbItem, item.getQuantity(), inventoryCache);
            }
        }

        // If amount is not provided or is zero, use calculated total from items
        if (saleInvoice.getAmount().compareTo(BigDecimal.ZERO) == 0) {
            saleInvoice.setAmount(totalAmount);
            // Recalculate balance due for CREDIT
            if ("CREDIT".equals(status)) {
                BigDecimal balanceDue = saleInvoice.getAmount().subtract(saleInvoice.getReceivedAmount());
                saleInvoice.setBalanceDue(balanceDue.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : balanceDue);
            }
        }

        saleInvoice.setItems(saleInvoiceItems);
        SaleInvoice savedSaleInvoice = saleInvoiceRepository.save(saleInvoice);

        return mapToResponseDTO(savedSaleInvoice);
    }

    @Transactional
    public SaleInvoiceResponseDTO convertFromDeliveryChallan(Long deliveryChallanId, SaleInvoiceRequestDTO requestDTO) throws Exception {
        SaleInvoiceDTO dto = requestDTO != null ? convertRequestToDTO(requestDTO) : null;
        Optional<DeliveryChallan> deliveryChallanOpt = deliveryChallanRepository.findById(deliveryChallanId);
        if (deliveryChallanOpt.isEmpty()) {
            throw new Exception("Delivery Challan not found with id: " + deliveryChallanId);
        }

        DeliveryChallan deliveryChallan = deliveryChallanOpt.get();
        
        // Create SaleInvoiceDTO from DeliveryChallan
        SaleInvoiceDTO saleInvoiceDTO = new SaleInvoiceDTO();
        saleInvoiceDTO.setDeliveryChallanId(deliveryChallanId);
        saleInvoiceDTO.setCustomerName(deliveryChallan.getCustomerName());
        saleInvoiceDTO.setAmount(deliveryChallan.getAmount());
        saleInvoiceDTO.setStateOfSupply(deliveryChallan.getStateOfSupply());
        saleInvoiceDTO.setDescription(deliveryChallan.getDescription());
        saleInvoiceDTO.setImage(deliveryChallan.getImage());
        saleInvoiceDTO.setDate(deliveryChallan.getDate());
        saleInvoiceDTO.setDueDate(deliveryChallan.getDueDate());
        saleInvoiceDTO.setUserId(deliveryChallan.getUserId());

        if (dto != null) {
            saleInvoiceDTO.setStatus(dto.getStatus() != null ? dto.getStatus().toUpperCase() : "CASH");
            saleInvoiceDTO.setPhoneNumber(dto.getPhoneNumber());
            saleInvoiceDTO.setReceivedAmount(dto.getReceivedAmount());
            saleInvoiceDTO.setBalanceDue(dto.getBalanceDue());
            saleInvoiceDTO.setPaymentType(dto.getPaymentType());
            if (dto.getCustomerName() != null) {
                saleInvoiceDTO.setCustomerName(dto.getCustomerName());
            }
            if (dto.getDescription() != null) {
                saleInvoiceDTO.setDescription(dto.getDescription());
            }
            if (dto.getDate() != null) {
                saleInvoiceDTO.setDate(dto.getDate());
            }
            if (dto.getDueDate() != null) {
                saleInvoiceDTO.setDueDate(dto.getDueDate());
            }
        } else {
            saleInvoiceDTO.setStatus("CASH");
        }

        List<SaleInvoiceItemDTO> items = new ArrayList<>();
        if (deliveryChallan.getItems() != null) {
            for (var deliveryChallanItem : deliveryChallan.getItems()) {
                SaleInvoiceItemDTO itemDTO = new SaleInvoiceItemDTO();
                itemDTO.setItemName(deliveryChallanItem.getItemName());
                itemDTO.setQuantity(deliveryChallanItem.getQuantity());
                itemDTO.setUnit(deliveryChallanItem.getUnit());
                itemDTO.setRate(deliveryChallanItem.getRate());
                itemDTO.setTaxIncluded(deliveryChallanItem.getTaxIncluded());
                itemDTO.setAmount(deliveryChallanItem.getAmount());
                items.add(itemDTO);
            }
        }
        saleInvoiceDTO.setItems(items);

        // Convert to RequestDTO and create
        SaleInvoiceRequestDTO request = convertDTOToRequest(saleInvoiceDTO);
        return createSaleInvoice(request);
    }

    public List<SaleInvoiceResponseDTO> getSaleInvoicesByUser(Long userId) {
        return saleInvoiceRepository.findByUserId(userId).stream()
                .map(this::mapToResponseDTO)
                .collect(java.util.stream.Collectors.toList());
    }

    public List<SaleInvoiceResponseDTO> getSaleInvoicesByUserAndStatus(Long userId, String status) {
        return saleInvoiceRepository.findByUserIdAndStatus(userId, status.toUpperCase()).stream()
                .map(this::mapToResponseDTO)
                .collect(java.util.stream.Collectors.toList());
    }

    public Optional<SaleInvoiceResponseDTO> getSaleInvoiceById(Long id, Long userId) {
        Optional<SaleInvoice> saleInvoiceOpt = saleInvoiceRepository.findById(id);
        if (saleInvoiceOpt.isPresent() && saleInvoiceOpt.get().getUserId().equals(userId)) {
            return Optional.of(mapToResponseDTO(saleInvoiceOpt.get()));
        }
        return Optional.empty();
    }

    @Transactional
    public SaleInvoiceResponseDTO updateSaleInvoice(Long id, SaleInvoiceRequestDTO requestDTO) throws Exception {
        SaleInvoiceDTO dto = convertRequestToDTO(requestDTO);
        Optional<SaleInvoice> saleInvoiceOpt = saleInvoiceRepository.findById(id);
        if (saleInvoiceOpt.isEmpty()) {
            throw new Exception("Sale Invoice not found with id: " + id);
        }
        
        SaleInvoice saleInvoice = saleInvoiceOpt.get();
        if (!saleInvoice.getUserId().equals(dto.getUserId())) {
            throw new Exception("Access denied: Sale Invoice belongs to userId " + saleInvoice.getUserId() + 
                    " but request has userId " + dto.getUserId());
        }
        
        // Update customer information
        saleInvoice.setCustomerName(dto.getCustomerName());
        saleInvoice.setPhoneNumber(dto.getPhoneNumber());

        // Update status
        if (dto.getStatus() != null) {
            String status = dto.getStatus().toUpperCase();
            saleInvoice.setStatus(status);
        }

        // Update fields
        if (dto.getAmount() != null) {
            saleInvoice.setAmount(dto.getAmount());
        }
        if (dto.getPaymentType() != null) {
            saleInvoice.setPaymentType(dto.getPaymentType());
        }
        if (dto.getStateOfSupply() != null) {
            saleInvoice.setStateOfSupply(dto.getStateOfSupply());
        }
        if (dto.getDescription() != null) {
            saleInvoice.setDescription(dto.getDescription());
        }
        if (dto.getImage() != null) {
            saleInvoice.setImage(dto.getImage());
        }
        if (dto.getDate() != null) {
            saleInvoice.setDate(dto.getDate());
        }
        if (dto.getDueDate() != null) {
            saleInvoice.setDueDate(dto.getDueDate());
        }

        // Update payment fields based on status
        String status = saleInvoice.getStatus();
        if ("CREDIT".equals(status)) {
            if (dto.getReceivedAmount() != null) {
                saleInvoice.setReceivedAmount(dto.getReceivedAmount());
            }
            // Recalculate balance due
            BigDecimal balanceDue = saleInvoice.getAmount().subtract(saleInvoice.getReceivedAmount());
            saleInvoice.setBalanceDue(balanceDue.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : balanceDue);
        } else {
            // For CASH: clear receivedAmount and balanceDue
            saleInvoice.setReceivedAmount(BigDecimal.ZERO);
            saleInvoice.setBalanceDue(BigDecimal.ZERO);
        }

        // Get user for stock management
        User user = userRepository.findById(dto.getUserId())
                .orElseThrow(() -> new Exception("User not found with id: " + dto.getUserId()));

        // Restore stock from old items before updating
        for (SaleInvoiceItem oldItem : saleInvoice.getItems()) {
            if (oldItem.getItemName() != null) {
                List<Item> existingOldItems = itemRepository.findByNameAndUser(oldItem.getItemName(), user);
                Optional<Item> oldDbItem = existingOldItems.isEmpty() ? Optional.empty() : Optional.of(existingOldItems.get(0));
                oldDbItem.ifPresent(item -> incrementInventoryStock(user, item, oldItem.getQuantity()));
            }
        }

        // Update items - remove old items and add new ones
        saleInvoice.getItems().clear();
        BigDecimal totalAmount = BigDecimal.ZERO;

        // Cache for inventory to avoid multiple database calls
        Map<Long, Inventory> inventoryCache = new ConcurrentHashMap<>();

        if (dto.getItems() != null && !dto.getItems().isEmpty()) {
            for (SaleInvoiceItemDTO itemDTO : dto.getItems()) {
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

                SaleInvoiceItem item = new SaleInvoiceItem();
                item.setSaleInvoice(saleInvoice);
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
                
                saleInvoice.getItems().add(item);

                // Decrement stock in Inventory table (Sale Invoice affects stock)
                decrementInventoryStock(user, dbItem, item.getQuantity(), inventoryCache);
            }
        }

        if (saleInvoice.getAmount().compareTo(BigDecimal.ZERO) == 0) {
            saleInvoice.setAmount(totalAmount);
        }
        // Recalculate balance due for CREDIT
        if ("CREDIT".equals(status)) {
            BigDecimal balanceDue = saleInvoice.getAmount().subtract(saleInvoice.getReceivedAmount());
            saleInvoice.setBalanceDue(balanceDue.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : balanceDue);
        }

        SaleInvoice savedSaleInvoice = saleInvoiceRepository.save(saleInvoice);
        return mapToResponseDTO(savedSaleInvoice);
    }

    @Transactional
    public void deleteSaleInvoice(Long id, Long userId) throws Exception {
        Optional<SaleInvoice> saleInvoiceOpt = saleInvoiceRepository.findById(id);
        if (saleInvoiceOpt.isEmpty() || !saleInvoiceOpt.get().getUserId().equals(userId)) {
            throw new Exception("Sale Invoice not found or access denied");
        }

        SaleInvoice saleInvoice = saleInvoiceOpt.get();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new Exception("User not found with id: " + userId));

        for (SaleInvoiceItem item : saleInvoice.getItems()) {
            if (item.getItemName() != null) {
                List<Item> existingDbItems = itemRepository.findByNameAndUser(item.getItemName(), user);
                Optional<Item> dbItem = existingDbItems.isEmpty() ? Optional.empty() : Optional.of(existingDbItems.get(0));
                dbItem.ifPresent(value -> incrementInventoryStock(user, value, item.getQuantity()));
            }
        }

        saleInvoiceRepository.deleteById(id);
    }

    private SaleInvoiceResponseDTO mapToResponseDTO(SaleInvoice saleInvoice) {
        BigDecimal totalInvoiceAmount = BigDecimal.ZERO;
        List<SaleInvoiceItemResponseDTO> itemDTOs = new ArrayList<>();
        
        for (SaleInvoiceItem item : saleInvoice.getItems()) {
            itemDTOs.add(SaleInvoiceItemResponseDTO.builder()
                    .id(item.getId())
                    .itemName(item.getItemName())
                    .quantity(item.getQuantity())
                    .returnedQuantity(item.getReturnedQuantity() != null ? item.getReturnedQuantity() : BigDecimal.ZERO)
                    .unit(item.getUnit())
                    .rate(item.getRate())
                    .taxIncluded(item.getTaxIncluded())
                    .amount(item.getAmount())
                    .description(item.getDescription())
                    .image(item.getImage())
                    .document(item.getDocument())
                    .build());
            totalInvoiceAmount = totalInvoiceAmount.add(item.getAmount());
        }

        // Normalize customer name: trim whitespace to ensure consistent matching
        String normalizedCustomerName = saleInvoice.getCustomerName() != null 
                ? saleInvoice.getCustomerName().trim() 
                : null;
        
        return SaleInvoiceResponseDTO.builder()
                .id(saleInvoice.getId())
                .refNo(saleInvoice.getRefNo())
                .refPrefix(saleInvoice.getRefPrefix())
                .deliveryChallanId(saleInvoice.getDeliveryChallanId())
                .status(saleInvoice.getStatus())
                .customerName(normalizedCustomerName)
                .phoneNumber(saleInvoice.getPhoneNumber())
                .amount(totalInvoiceAmount.compareTo(BigDecimal.ZERO) > 0 ? totalInvoiceAmount : saleInvoice.getAmount())
                .receivedAmount(saleInvoice.getReceivedAmount())
                .balanceDue(saleInvoice.getBalanceDue())
                .paymentType(saleInvoice.getPaymentType())
                .stateOfSupply(saleInvoice.getStateOfSupply())
                .description(saleInvoice.getDescription())
                .image(saleInvoice.getImage())
                .date(saleInvoice.getDate())
                .dueDate(saleInvoice.getDueDate())
                .userId(saleInvoice.getUserId())
                .items(itemDTOs)
                .build();
    }

    /**
     * Convert RequestDTO to internal DTO
     */
    private SaleInvoiceDTO convertRequestToDTO(SaleInvoiceRequestDTO requestDTO) {
        SaleInvoiceDTO dto = new SaleInvoiceDTO();
        dto.setStatus(requestDTO.getStatus());
        dto.setCustomerName(requestDTO.getCustomerName());
        dto.setPhoneNumber(requestDTO.getPhoneNumber());
        dto.setDeliveryChallanId(requestDTO.getDeliveryChallanId());
        dto.setRefPrefix(requestDTO.getRefPrefix());
        dto.setAmount(requestDTO.getAmount());
        dto.setPaymentType(requestDTO.getPaymentType());
        dto.setStateOfSupply(requestDTO.getStateOfSupply());
        dto.setDescription(requestDTO.getDescription());
        dto.setImage(requestDTO.getImage());
        dto.setDate(requestDTO.getDate());
        dto.setDueDate(requestDTO.getDueDate());
        dto.setUserId(requestDTO.getUserId());
        dto.setReceivedAmount(requestDTO.getReceivedAmount());
        dto.setBalanceDue(requestDTO.getBalanceDue());

        if (requestDTO.getItems() != null) {
            List<SaleInvoiceItemDTO> items = requestDTO.getItems().stream()
                    .map(item -> {
                        SaleInvoiceItemDTO itemDTO = new SaleInvoiceItemDTO();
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
                    .collect(java.util.stream.Collectors.toList());
            dto.setItems(items);
        }

        return dto;
    }

    /**
     * Convert internal DTO to RequestDTO (for convertFromDeliveryChallan)
     */
    private SaleInvoiceRequestDTO convertDTOToRequest(SaleInvoiceDTO dto) {
        SaleInvoiceRequestDTO requestDTO = SaleInvoiceRequestDTO.builder()
                .status(dto.getStatus())
                .customerName(dto.getCustomerName())
                .phoneNumber(dto.getPhoneNumber())
                .deliveryChallanId(dto.getDeliveryChallanId())
                .refPrefix(dto.getRefPrefix())
                .amount(dto.getAmount())
                .paymentType(dto.getPaymentType())
                .stateOfSupply(dto.getStateOfSupply())
                .description(dto.getDescription())
                .image(dto.getImage())
                .date(dto.getDate())
                .dueDate(dto.getDueDate())
                .userId(dto.getUserId())
                .receivedAmount(dto.getReceivedAmount())
                .balanceDue(dto.getBalanceDue())
                .build();

        if (dto.getItems() != null) {
            List<SaleInvoiceItemRequestDTO> items = dto.getItems().stream()
                    .map(item -> SaleInvoiceItemRequestDTO.builder()
                            .itemName(item.getItemName())
                            .quantity(item.getQuantity())
                            .unit(item.getUnit())
                            .rate(item.getRate())
                            .taxIncluded(item.getTaxIncluded())
                            .description(item.getDescription())
                            .image(item.getImage())
                            .document(item.getDocument())
                            .build())
                    .collect(java.util.stream.Collectors.toList());
            requestDTO.setItems(items);
        }

        return requestDTO;
    }

    private String getDefaultPrefix() {
        return "SI";
    }

    private String generateNextRefNo(Long userId, String prefix) {
        Optional<SaleInvoice> lastSaleInvoice = saleInvoiceRepository.findTopByUserIdOrderByIdDesc(userId);
        
        long nextNumber = 1;
        if (lastSaleInvoice.isPresent()) {
            String lastRefNo = lastSaleInvoice.get().getRefNo();
            if (lastRefNo != null && !lastRefNo.isEmpty()) {
                try {
                    String numericPart = lastRefNo.replaceAll("[^0-9]", "");
                    if (!numericPart.isEmpty()) {
                        nextNumber = Long.parseLong(numericPart) + 1;
                    }
                } catch (Exception e) {
                    nextNumber = lastSaleInvoice.get().getId() + 1;
                }
            } else {
                nextNumber = lastSaleInvoice.get().getId() + 1;
            }
        }
        return prefix.trim().toUpperCase() + "-" + nextNumber;
    }

    private void decrementInventoryStock(
            User user,
            Item item,
            BigDecimal quantity,
            Map<Long, Inventory> inventoryCache
    ) {
        if (quantity == null || quantity.compareTo(BigDecimal.ZERO) <= 0) {
            return;
        }

        Inventory inventory = inventoryCache.computeIfAbsent(
                item.getId(),
                id -> findInventoryOrThrow(user, item)
        );

        int quantityToDeduct = requireSaleUnits(quantity, item.getName());

        int currentStock = Optional.ofNullable(inventory.getCurrentStock()).orElse(0);
        if (currentStock <= 0) {
            throw new IllegalArgumentException("Stock is 0 for item: " + item.getName());
        }
        if (currentStock < quantityToDeduct) {
            throw new IllegalArgumentException("Only " + currentStock + " units of " + item.getName()
                    + " are available in inventory");
        }

        int updatedStock = currentStock - quantityToDeduct;
        inventory.setCurrentStock(updatedStock);
        inventory.setLastUpdated(new Date());
        inventoryRepository.save(inventory);
    }

    private void incrementInventoryStock(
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
            int quantityToRestore = requireSaleUnits(quantity, item.getName());
            int currentStock = Optional.ofNullable(inventory.getCurrentStock()).orElse(0);
            inventory.setCurrentStock(currentStock + quantityToRestore);
            inventory.setLastUpdated(new Date());
            inventoryRepository.save(inventory);
        }
    }

    private Inventory findInventoryOrThrow(User user, Item item) {
        return inventoryRepository.findByItemIdAndUser(item.getId(), user)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Item '" + item.getName() + "' is not in your inventory. Please add it before creating a sale invoice."
                ));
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
}

