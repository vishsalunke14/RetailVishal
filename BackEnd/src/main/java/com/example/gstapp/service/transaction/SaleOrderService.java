package com.example.gstapp.service.transaction;

import com.example.gstapp.dto.transaction.SaleOrderDTO;
import com.example.gstapp.dto.transaction.SaleOrderItemDTO;
import com.example.gstapp.dto.transaction.SaleOrderRequestDTO;
import com.example.gstapp.dto.transaction.SaleOrderResponseDTO;
import com.example.gstapp.dto.transaction.SaleOrderItemRequestDTO;
import com.example.gstapp.dto.transaction.SaleOrderItemResponseDTO;
import java.util.stream.Collectors;
import com.example.gstapp.model.customer.Customer;
import com.example.gstapp.model.transaction.Quotation;
import com.example.gstapp.model.transaction.SaleOrder;
import com.example.gstapp.model.transaction.SaleOrderItem;
import com.example.gstapp.repository.customer.CustomerRepository;
import com.example.gstapp.repository.transaction.QuotationRepository;
import com.example.gstapp.repository.transaction.SaleOrderRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.nio.file.AccessDeniedException;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class SaleOrderService {

    private final SaleOrderRepository saleOrderRepository;
    private final QuotationRepository quotationRepository;
    private final CustomerRepository customerRepository;

    @Transactional
    public SaleOrderResponseDTO createSaleOrder(SaleOrderRequestDTO requestDTO) {
        SaleOrderDTO dto = convertRequestToDTO(requestDTO);
        SaleOrder saleOrder = new SaleOrder();
        
        // Set customer information
        saleOrder.setCustomerName(dto.getCustomerName());
        saleOrder.setPhoneNumber(dto.getPhoneNumber());
        
        // If customerName is provided, fetch customer balance
        if (dto.getCustomerName() != null && !dto.getCustomerName().isEmpty()) {
            Optional<Customer> customerOpt = customerRepository.findByNameAndUserId(
                dto.getCustomerName(), dto.getUserId());
            if (customerOpt.isPresent()) {
                Customer customer = customerOpt.get();
                saleOrder.setCustomerBalance(customer.getBalance());
            } else {
                saleOrder.setCustomerBalance(dto.getCustomerBalance() != null ? 
                    dto.getCustomerBalance() : BigDecimal.ZERO);
            }
        } else {
            saleOrder.setCustomerBalance(BigDecimal.ZERO);
        }

        // Set quotation ID if provided
        saleOrder.setQuotationId(dto.getQuotationId());

        // Auto-generate prefix if not provided
        String prefix = dto.getRefPrefix();
        if (prefix == null || prefix.trim().isEmpty()) {
            prefix = getDefaultPrefix(); // Default: "SO"
        }
        
        // Generate reference number with prefix
        String refNo = generateNextRefNo(dto.getUserId(), prefix);
        saleOrder.setRefNo(refNo);
        saleOrder.setRefPrefix(prefix);

        saleOrder.setAmount(dto.getAmount() != null ? dto.getAmount() : BigDecimal.ZERO);
        saleOrder.setAdvanceAmount(dto.getAdvanceAmount() != null ? dto.getAdvanceAmount() : BigDecimal.ZERO);
        
        // Calculate balance due: amount - advanceAmount
        BigDecimal balanceDue = saleOrder.getAmount().subtract(saleOrder.getAdvanceAmount());
        saleOrder.setBalanceDue(balanceDue);
        
        saleOrder.setPaymentType(dto.getPaymentType());
        saleOrder.setStateOfSupply(dto.getStateOfSupply());
        saleOrder.setDueDate(dto.getDueDate());
        saleOrder.setDescription(dto.getDescription());
        saleOrder.setImage(dto.getImage());
        saleOrder.setDate(dto.getDate());
        saleOrder.setUserId(dto.getUserId());

        List<SaleOrderItem> saleOrderItems = new ArrayList<>();
        BigDecimal totalAmount = BigDecimal.ZERO;

        // Process items
        if (dto.getItems() != null && !dto.getItems().isEmpty()) {
            for (SaleOrderItemDTO itemDTO : dto.getItems()) {
                SaleOrderItem item = new SaleOrderItem();
                item.setSaleOrder(saleOrder);
                item.setItemName(itemDTO.getItemName());
                item.setQuantity(itemDTO.getQuantity() != null ? itemDTO.getQuantity() : BigDecimal.ZERO);
                item.setUnit(itemDTO.getUnit());
                item.setRate(itemDTO.getRate() != null ? itemDTO.getRate() : BigDecimal.ZERO);
                item.setTaxIncluded(itemDTO.getTaxIncluded() != null ? itemDTO.getTaxIncluded() : false);
                
                // Calculate amount: rate * quantity
                BigDecimal itemAmount = item.getRate().multiply(item.getQuantity());
                item.setAmount(itemAmount);
                
                totalAmount = totalAmount.add(itemAmount);
                saleOrderItems.add(item);
            }
        }

        // If amount is not provided or is zero, use calculated total from items
        if (saleOrder.getAmount().compareTo(BigDecimal.ZERO) == 0) {
            saleOrder.setAmount(totalAmount);
            // Recalculate balance due
            saleOrder.setBalanceDue(saleOrder.getAmount().subtract(saleOrder.getAdvanceAmount()));
        }

        saleOrder.setItems(saleOrderItems);
        SaleOrder savedSaleOrder = saleOrderRepository.save(saleOrder);

        return mapToResponseDTO(savedSaleOrder);
    }

    @Transactional
    public SaleOrderResponseDTO convertFromQuotation(Long quotationId, SaleOrderRequestDTO requestDTO) {
        SaleOrderDTO dto = requestDTO != null ? convertRequestToDTO(requestDTO) : null;
        Optional<Quotation> quotationOpt = quotationRepository.findById(quotationId);
        if (quotationOpt.isEmpty()) {
            throw new EntityNotFoundException("Quotation not found with id: " + quotationId);
        }

        Quotation quotation = quotationOpt.get();
        
        // Create SaleOrderDTO from Quotation
        SaleOrderDTO saleOrderDTO = new SaleOrderDTO();
        saleOrderDTO.setQuotationId(quotationId);
        saleOrderDTO.setCustomerName(quotation.getCustomerName());
        saleOrderDTO.setCustomerBalance(quotation.getCustomerBalance());
        saleOrderDTO.setAmount(quotation.getAmount());
        saleOrderDTO.setStateOfSupply(quotation.getStateOfSupply());
        saleOrderDTO.setDescription(quotation.getDescription());
        saleOrderDTO.setImage(quotation.getImage());
        saleOrderDTO.setDate(quotation.getDate());
        saleOrderDTO.setUserId(quotation.getUserId());
        
        // Set advance amount and payment type from dto if provided
        if (dto != null) {
            saleOrderDTO.setAdvanceAmount(dto.getAdvanceAmount());
            saleOrderDTO.setBalanceDue(dto.getBalanceDue());
            saleOrderDTO.setPaymentType(dto.getPaymentType());
            saleOrderDTO.setDueDate(dto.getDueDate());
            saleOrderDTO.setPhoneNumber(dto.getPhoneNumber());
        } else {
            saleOrderDTO.setAdvanceAmount(BigDecimal.ZERO);
            saleOrderDTO.setBalanceDue(quotation.getAmount());
        }

        // Convert quotation items to sale order items
        List<SaleOrderItemDTO> items = new ArrayList<>();
        if (quotation.getItems() != null) {
            for (var quotationItem : quotation.getItems()) {
                SaleOrderItemDTO itemDTO = new SaleOrderItemDTO();
                itemDTO.setItemName(quotationItem.getItemName());
                itemDTO.setQuantity(quotationItem.getQuantity());
                itemDTO.setUnit(quotationItem.getUnit());
                itemDTO.setRate(quotationItem.getRate());
                itemDTO.setTaxIncluded(quotationItem.getTaxIncluded());
                itemDTO.setAmount(quotationItem.getAmount());
                items.add(itemDTO);
            }
        }
        saleOrderDTO.setItems(items);

        // Convert to RequestDTO and create
        SaleOrderRequestDTO request = convertDTOToRequest(saleOrderDTO);
        return createSaleOrder(request);
    }

    public List<SaleOrderResponseDTO> getSaleOrdersByUser(Long userId) {
        return saleOrderRepository.findByUserId(userId).stream()
                .map(this::mapToResponseDTO)
                .collect(Collectors.toList());
    }

    public Optional<SaleOrderResponseDTO> getSaleOrderById(Long id, Long userId) {
        Optional<SaleOrder> saleOrderOpt = saleOrderRepository.findById(id);
        if (saleOrderOpt.isPresent() && saleOrderOpt.get().getUserId().equals(userId)) {
            return Optional.of(mapToResponseDTO(saleOrderOpt.get()));
        }
        return Optional.empty();
    }

    @Transactional
    public SaleOrderResponseDTO updateSaleOrder(Long id, SaleOrderRequestDTO requestDTO) throws Exception {
        SaleOrderDTO dto = convertRequestToDTO(requestDTO);
        Optional<SaleOrder> saleOrderOpt = saleOrderRepository.findById(id);
        if (saleOrderOpt.isEmpty()) {
            throw new EntityNotFoundException("Sale Order not found with id: " + id);
        }
        
        SaleOrder saleOrder = saleOrderOpt.get();
        if (!saleOrder.getUserId().equals(dto.getUserId())) {
            throw new AccessDeniedException("Access denied: Sale Order belongs to userId " + saleOrder.getUserId() +
                    " but request has userId " + dto.getUserId());
        }
        
        // Update customer information
        saleOrder.setCustomerName(dto.getCustomerName());
        saleOrder.setPhoneNumber(dto.getPhoneNumber());
        if (dto.getCustomerName() != null && !dto.getCustomerName().isEmpty()) {
            Optional<Customer> customerOpt = customerRepository.findByNameAndUserId(
                dto.getCustomerName(), dto.getUserId());
            customerOpt.ifPresent(customer -> saleOrder.setCustomerBalance(customer.getBalance()));
        }

        // Update fields
        if (dto.getAmount() != null) {
            saleOrder.setAmount(dto.getAmount());
        }
        if (dto.getAdvanceAmount() != null) {
            saleOrder.setAdvanceAmount(dto.getAdvanceAmount());
        }
        // Recalculate balance due
        saleOrder.setBalanceDue(saleOrder.getAmount().subtract(saleOrder.getAdvanceAmount()));
        
        if (dto.getPaymentType() != null) {
            saleOrder.setPaymentType(dto.getPaymentType());
        }
        if (dto.getStateOfSupply() != null) {
            saleOrder.setStateOfSupply(dto.getStateOfSupply());
        }
        if (dto.getDueDate() != null) {
            saleOrder.setDueDate(dto.getDueDate());
        }
        if (dto.getDescription() != null) {
            saleOrder.setDescription(dto.getDescription());
        }
        if (dto.getImage() != null) {
            saleOrder.setImage(dto.getImage());
        }
        if (dto.getDate() != null) {
            saleOrder.setDate(dto.getDate());
        }

        // Update items - remove old items and add new ones
        saleOrder.getItems().clear();
        BigDecimal totalAmount = BigDecimal.ZERO;

        if (dto.getItems() != null && !dto.getItems().isEmpty()) {
            for (SaleOrderItemDTO itemDTO : dto.getItems()) {
                SaleOrderItem item = new SaleOrderItem();
                item.setSaleOrder(saleOrder);
                item.setItemName(itemDTO.getItemName());
                item.setQuantity(itemDTO.getQuantity() != null ? itemDTO.getQuantity() : BigDecimal.ZERO);
                item.setUnit(itemDTO.getUnit());
                item.setRate(itemDTO.getRate() != null ? itemDTO.getRate() : BigDecimal.ZERO);
                item.setTaxIncluded(itemDTO.getTaxIncluded() != null ? itemDTO.getTaxIncluded() : false);
                
                BigDecimal itemAmount = item.getRate().multiply(item.getQuantity());
                item.setAmount(itemAmount);
                totalAmount = totalAmount.add(itemAmount);
                
                saleOrder.getItems().add(item);
            }
        }

        if (saleOrder.getAmount().compareTo(BigDecimal.ZERO) == 0) {
            saleOrder.setAmount(totalAmount);
        }
        // Recalculate balance due
        saleOrder.setBalanceDue(saleOrder.getAmount().subtract(saleOrder.getAdvanceAmount()));

        SaleOrder savedSaleOrder = saleOrderRepository.save(saleOrder);
        return mapToResponseDTO(savedSaleOrder);
    }

    @Transactional
    public void deleteSaleOrder(Long id, Long userId) throws Exception {
        Optional<SaleOrder> saleOrderOpt = saleOrderRepository.findById(id);
        if (saleOrderOpt.isEmpty() || !saleOrderOpt.get().getUserId().equals(userId)) {
            throw new Exception("Sale Order not found or access denied");
        }
        saleOrderRepository.deleteById(id);
    }

    private SaleOrderResponseDTO mapToResponseDTO(SaleOrder saleOrder) {
        List<SaleOrderItemResponseDTO> items = saleOrder.getItems().stream()
                .map(item -> SaleOrderItemResponseDTO.builder()
                        .id(item.getId())
                        .itemName(item.getItemName())
                        .quantity(item.getQuantity())
                        .unit(item.getUnit())
                        .rate(item.getRate())
                        .taxIncluded(item.getTaxIncluded())
                        .amount(item.getAmount())
                        .build())
                .collect(Collectors.toList());

        return SaleOrderResponseDTO.builder()
                .id(saleOrder.getId())
                .refNo(saleOrder.getRefNo())
                .refPrefix(saleOrder.getRefPrefix())
                .quotationId(saleOrder.getQuotationId())
                .customerName(saleOrder.getCustomerName())
                .phoneNumber(saleOrder.getPhoneNumber())
                .customerBalance(saleOrder.getCustomerBalance())
                .amount(saleOrder.getAmount())
                .advanceAmount(saleOrder.getAdvanceAmount())
                .balanceDue(saleOrder.getBalanceDue())
                .paymentType(saleOrder.getPaymentType())
                .stateOfSupply(saleOrder.getStateOfSupply())
                .dueDate(saleOrder.getDueDate())
                .description(saleOrder.getDescription())
                .image(saleOrder.getImage())
                .date(saleOrder.getDate())
                .userId(saleOrder.getUserId())
                .items(items)
                .build();
    }

    private SaleOrderDTO convertRequestToDTO(SaleOrderRequestDTO requestDTO) {
        SaleOrderDTO dto = new SaleOrderDTO();
        dto.setCustomerName(requestDTO.getCustomerName());
        dto.setPhoneNumber(requestDTO.getPhoneNumber());
        dto.setCustomerBalance(requestDTO.getCustomerBalance());
        dto.setQuotationId(requestDTO.getQuotationId());
        dto.setRefPrefix(requestDTO.getRefPrefix());
        dto.setAmount(requestDTO.getAmount());
        dto.setAdvanceAmount(requestDTO.getAdvanceAmount());
        dto.setBalanceDue(requestDTO.getBalanceDue());
        dto.setPaymentType(requestDTO.getPaymentType());
        dto.setStateOfSupply(requestDTO.getStateOfSupply());
        dto.setDueDate(requestDTO.getDueDate());
        dto.setDescription(requestDTO.getDescription());
        dto.setImage(requestDTO.getImage());
        dto.setDate(requestDTO.getDate());
        dto.setUserId(requestDTO.getUserId());

        if (requestDTO.getItems() != null) {
            List<SaleOrderItemDTO> items = requestDTO.getItems().stream()
                    .map(item -> {
                        SaleOrderItemDTO itemDTO = new SaleOrderItemDTO();
                        itemDTO.setItemName(item.getItemName());
                        itemDTO.setQuantity(item.getQuantity());
                        itemDTO.setUnit(item.getUnit());
                        itemDTO.setRate(item.getRate());
                        itemDTO.setTaxIncluded(item.getTaxIncluded());
                        return itemDTO;
                    })
                    .collect(Collectors.toList());
            dto.setItems(items);
        }

        return dto;
    }

    private SaleOrderRequestDTO convertDTOToRequest(SaleOrderDTO dto) {
        SaleOrderRequestDTO requestDTO = SaleOrderRequestDTO.builder()
                .customerName(dto.getCustomerName())
                .phoneNumber(dto.getPhoneNumber())
                .customerBalance(dto.getCustomerBalance())
                .quotationId(dto.getQuotationId())
                .refPrefix(dto.getRefPrefix())
                .amount(dto.getAmount())
                .advanceAmount(dto.getAdvanceAmount())
                .balanceDue(dto.getBalanceDue())
                .paymentType(dto.getPaymentType())
                .stateOfSupply(dto.getStateOfSupply())
                .dueDate(dto.getDueDate())
                .description(dto.getDescription())
                .image(dto.getImage())
                .date(dto.getDate())
                .userId(dto.getUserId())
                .build();

        if (dto.getItems() != null) {
            List<SaleOrderItemRequestDTO> items = dto.getItems().stream()
                    .map(item -> SaleOrderItemRequestDTO.builder()
                            .itemName(item.getItemName())
                            .quantity(item.getQuantity())
                            .unit(item.getUnit())
                            .rate(item.getRate())
                            .taxIncluded(item.getTaxIncluded())
                            .build())
                    .collect(Collectors.toList());
            requestDTO.setItems(items);
        }

        return requestDTO;
    }

    /**
     * Get default prefix for sale orders
     */
    private String getDefaultPrefix() {
        return "SO"; // Default prefix for Sale Orders
    }

    /**
     * Generate next reference number with prefix
     * Format: {PREFIX}-{NUMBER}
     */
    private String generateNextRefNo(Long userId, String prefix) {
        Optional<SaleOrder> lastSaleOrder = saleOrderRepository.findTopByUserIdOrderByIdDesc(userId);
        
        long nextNumber = 1;
        if (lastSaleOrder.isPresent()) {
            String lastRefNo = lastSaleOrder.get().getRefNo();
            if (lastRefNo != null && !lastRefNo.isEmpty()) {
                try {
                    // Extract numeric part from reference number
                    String numericPart = lastRefNo.replaceAll("[^0-9]", "");
                    if (!numericPart.isEmpty()) {
                        nextNumber = Long.parseLong(numericPart) + 1;
                    }
                } catch (Exception e) {
                    // If parsing fails, use ID-based increment
                    nextNumber = lastSaleOrder.get().getId() + 1;
                }
            } else {
                nextNumber = lastSaleOrder.get().getId() + 1;
            }
        }

        // Prefix is always provided (auto-generated if not specified)
        return prefix.trim().toUpperCase() + "-" + nextNumber;
    }
}

