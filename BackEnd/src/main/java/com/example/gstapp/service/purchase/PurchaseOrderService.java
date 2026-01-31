package com.example.gstapp.service.purchase;


import com.example.gstapp.dto.purchase.*;
import com.example.gstapp.dto.purchase.PurchaseOrderRequestDTO;
import com.example.gstapp.dto.purchase.PurchaseOrderResponseDTO;
import com.example.gstapp.dto.purchase.PurchaseOrderDTO;
import com.example.gstapp.dto.purchase.PurchaseOrderItemRequestDTO;
import com.example.gstapp.dto.purchase.PurchaseOrderItemDTO;
import com.example.gstapp.dto.purchase.PurchaseOrderItemResponseDTO;
import com.example.gstapp.model.purchase.PurchaseOrder;
import com.example.gstapp.model.inventory.Item;
import com.example.gstapp.model.customer.Supplier;
import com.example.gstapp.repository.purchase.PurchaseOrderRepository;
import com.example.gstapp.repository.inventory.ItemRepository;
import com.example.gstapp.repository.customer.SupplierRepository;
import com.example.gstapp.validator.PurchaseOrderValidator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Service class for managing Purchase Orders.
 * <p>>
 * This class provides methods for creating and retrieving purchase orders.
 * It orchestrates the validation, calculation, and persistence of purchase order data.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PurchaseOrderService {

    private final PurchaseOrderRepository poRepository;
    private final ItemRepository itemRepository;
    private final SupplierRepository supplierRepository;

    // Components
    private final PurchaseOrderValidator validator;
    private final PurchaseOrderCalculator calculator;
    private final PurchaseOrderMapper mapper;

    /**
     * Creates a new purchase order.
     */
    @Transactional
    public PurchaseOrderResponseDTO createPurchaseOrder(PurchaseOrderRequestDTO requestDTO) {
        log.info("Creating purchase order for supplier ID: {}", requestDTO.getSupplierId());
        
        // Convert RequestDTO to internal DTO
        PurchaseOrderDTO dto = convertRequestToDTO(requestDTO);
        
        // 1. DATA PREFETCHING
        Set<Long> itemIds = dto.getItems().stream()
                .map(PurchaseOrderItemDTO::getItemId)
                .collect(Collectors.toSet());
        log.debug("Prefetching data for item IDs: {}", itemIds);

        Map<Long, Item> itemMap = itemRepository.findAllById(itemIds).stream()
                .collect(Collectors.toMap(Item::getId, Function.identity()));

        // 2. Validation
        log.debug("Validating purchase order DTO");
        validator.validate(dto, itemMap.keySet());

        // 3. FETCH REMAINING DATA
        Supplier supplier = supplierRepository.findById(dto.getSupplierId()).orElseThrow();
        log.debug("Fetched supplier: {}", supplier.getName());

        // 4. Map to Entity
        log.debug("Mapping DTO to entity");
        PurchaseOrder purchaseOrder = mapper.toEntity(dto, supplier, itemMap);

        // 5. Calculator Business Math
        log.debug("Calculating order total");
        calculator.calculateOrderTotal(purchaseOrder);

        // 6. Persist
        log.debug("Saving purchase order to the database");
        PurchaseOrder savedPurchaseOrder = poRepository.save(purchaseOrder);

        // 7. Return ResponseDTO
        log.info("Successfully created purchase order with ID: {}", savedPurchaseOrder.getId());
        return convertToResponseDTO(savedPurchaseOrder);
    }

    /**
     * Retrieves all purchase orders for a given user.
     */
    public List<PurchaseOrderResponseDTO> getOrdersByUser(Long userId) {
        log.info("Fetching purchase orders for user ID: {}", userId);
        List<PurchaseOrderResponseDTO> orders = poRepository.findByUserId(userId).stream()
                .map(this::convertToResponseDTO)
                .toList();
        log.info("Found {} purchase orders for user ID: {}", orders.size(), userId);
        return orders;
    }

    /**
     * Get purchase order by ID and user ID
     */
    public PurchaseOrderResponseDTO getOrderById(Long id, Long userId) {
        log.info("Fetching purchase order ID: {} for user ID: {}", id, userId);
        PurchaseOrder order = poRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new RuntimeException("Purchase order not found"));
        return convertToResponseDTO(order);
    }

    /**
     * Update purchase order
     */
    @Transactional
    public PurchaseOrderResponseDTO updateOrder(Long id, Long userId, PurchaseOrderRequestDTO requestDTO) {
        log.info("Updating purchase order ID: {} for user ID: {}", id, userId);
        
        PurchaseOrder existing = poRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new RuntimeException("Purchase order not found"));

        // Convert RequestDTO to internal DTO
        PurchaseOrderDTO dto = convertRequestToDTO(requestDTO);
        
        // Prefetch items
        Set<Long> itemIds = dto.getItems().stream()
                .map(PurchaseOrderItemDTO::getItemId)
                .collect(Collectors.toSet());
        Map<Long, Item> itemMap = itemRepository.findAllById(itemIds).stream()
                .collect(Collectors.toMap(Item::getId, Function.identity()));

        // Validate
        validator.validate(dto, itemMap.keySet());

        // Fetch supplier
        Supplier supplier = supplierRepository.findById(dto.getSupplierId()).orElseThrow();

        // Update entity
        PurchaseOrder updated = mapper.toEntity(dto, supplier, itemMap);
        updated.setId(existing.getId());
        calculator.calculateOrderTotal(updated);

        PurchaseOrder saved = poRepository.save(updated);
        return convertToResponseDTO(saved);
    }

    /**
     * Delete purchase order
     */
    @Transactional
    public void deleteOrder(Long id, Long userId) {
        log.info("Deleting purchase order ID: {} for user ID: {}", id, userId);
        PurchaseOrder order = poRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new RuntimeException("Purchase order not found"));
        poRepository.delete(order);
    }

    /**
     * Convert RequestDTO to internal PurchaseOrderDTO
     */
    private PurchaseOrderDTO convertRequestToDTO(PurchaseOrderRequestDTO requestDTO) {
        PurchaseOrderDTO dto = new PurchaseOrderDTO();
        dto.setSupplierId(requestDTO.getSupplierId());
        dto.setPartyName(requestDTO.getPartyName());
        dto.setDueDate(requestDTO.getDueDate());
        dto.setTotalAmount(requestDTO.getTotalAmount());
        dto.setAdvanceAmount(requestDTO.getAdvanceAmount());
        dto.setBalanceDue(requestDTO.getBalanceDue());
        dto.setPaymentType(requestDTO.getPaymentType());
        dto.setRefNo(requestDTO.getRefNo());
        dto.setDescription(requestDTO.getDescription());
        dto.setStateOfSupply(requestDTO.getStateOfSupply());
        dto.setUserId(requestDTO.getUserId());
        
        // Convert items
        if (requestDTO.getItems() != null) {
            List<PurchaseOrderItemDTO> items = requestDTO.getItems().stream()
                    .map(this::convertItemRequestToDTO)
                    .collect(Collectors.toList());
            dto.setItems(items);
        }
        
        return dto;
    }

    /**
     * Convert PurchaseOrderItemRequestDTO to PurchaseOrderItemDTO
     */
    private PurchaseOrderItemDTO convertItemRequestToDTO(PurchaseOrderItemRequestDTO requestDTO) {
        PurchaseOrderItemDTO dto = new PurchaseOrderItemDTO();
        dto.setItemId(requestDTO.getItemId());
        dto.setQuantity(requestDTO.getQuantity());
        dto.setRate(requestDTO.getRate());
        dto.setAmount(requestDTO.getAmount());
        return dto;
    }

    /**
     * Convert PurchaseOrder entity to ResponseDTO
     */
    private PurchaseOrderResponseDTO convertToResponseDTO(PurchaseOrder order) {
        PurchaseOrderDTO dto = mapper.toDTO(order);
        
        PurchaseOrderResponseDTO responseDTO = PurchaseOrderResponseDTO.builder()
                .id(order.getId())
                .supplierId(dto.getSupplierId())
                .supplierName(order.getSupplier() != null ? order.getSupplier().getName() : null)
                .partyName(dto.getPartyName())
                .dueDate(dto.getDueDate())
                .totalAmount(dto.getTotalAmount())
                .advanceAmount(dto.getAdvanceAmount())
                .balanceDue(dto.getBalanceDue())
                .paymentType(dto.getPaymentType())
                .refNo(dto.getRefNo())
                .description(dto.getDescription())
                .stateOfSupply(dto.getStateOfSupply())
                .userId(dto.getUserId())
                .createdAt(order.getCreatedAt())
                .updatedAt(order.getUpdatedAt())
                .build();

        // Convert items
        if (order.getItems() != null) {
            List<PurchaseOrderItemResponseDTO> items = order.getItems().stream()
                    .map(item -> PurchaseOrderItemResponseDTO.builder()
                            .id(item.getId())
                            .itemId(item.getItem().getId())
                            .itemName(item.getItem().getName())
                            .quantity(item.getQuantity())
                            .rate(item.getRate())
                            .amount(item.getAmount())
                            .build())
                    .collect(Collectors.toList());
            responseDTO.setItems(items);
        }

        return responseDTO;
    }

}
