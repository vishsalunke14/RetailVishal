package com.example.gstapp.service.transaction;

import com.example.gstapp.dto.transaction.DeliveryChallanDTO;
import com.example.gstapp.dto.transaction.DeliveryChallanItemDTO;
import com.example.gstapp.dto.transaction.DeliveryChallanRequestDTO;
import com.example.gstapp.dto.transaction.DeliveryChallanResponseDTO;
import com.example.gstapp.dto.transaction.DeliveryChallanItemRequestDTO;
import com.example.gstapp.dto.transaction.DeliveryChallanItemResponseDTO;
import com.example.gstapp.model.transaction.DeliveryChallan;
import com.example.gstapp.model.transaction.DeliveryChallanItem;
import com.example.gstapp.model.transaction.SaleOrder;
import com.example.gstapp.repository.transaction.DeliveryChallanRepository;
import com.example.gstapp.repository.transaction.SaleOrderRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DeliveryChallanService {

    private final DeliveryChallanRepository deliveryChallanRepository;
    private final SaleOrderRepository saleOrderRepository;
    private static final Pattern NUMERIC_PART_PATTERN = Pattern.compile("\\d+$");

    @Transactional
    public DeliveryChallanResponseDTO createDeliveryChallan(DeliveryChallanRequestDTO requestDTO) {
        DeliveryChallanDTO dto = convertRequestToDTO(requestDTO);
        DeliveryChallan deliveryChallan = new DeliveryChallan();
        deliveryChallan.setCustomerName(dto.getCustomerName());
        deliveryChallan.setUserId(dto.getUserId());
        updateEntityCommonFields(deliveryChallan, dto);

        String prefix = (dto.getRefPrefix() == null || dto.getRefPrefix().trim().isEmpty())
                ? "DC"
                : dto.getRefPrefix();

        deliveryChallan.setRefPrefix(prefix);
        deliveryChallan.setRefNo(generateNextRefNo(dto.getUserId(), prefix));
        processItemsAndTotal(deliveryChallan, dto.getItems());

        DeliveryChallan savedDeliveryChallan = deliveryChallanRepository.save(deliveryChallan);
        return mapToResponseDTO(savedDeliveryChallan);
    }

    @Transactional
    public DeliveryChallanResponseDTO updateDeliveryChallan(Long id, DeliveryChallanRequestDTO requestDTO) {
        DeliveryChallanDTO dto = convertRequestToDTO(requestDTO);
        DeliveryChallan deliveryChallan = deliveryChallanRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Delivery Challan not found with id: " + id));

        if (!deliveryChallan.getUserId().equals(dto.getUserId())) {
            throw new AccessDeniedException("Access denied for userId: " + dto.getUserId());
        }

        if (dto.getCustomerName() != null) deliveryChallan.setCustomerName(dto.getCustomerName());
        updateEntityCommonFields(deliveryChallan, dto);

        if (dto.getItems() != null) {
            deliveryChallan.getItems().clear();
            processItemsAndTotal(deliveryChallan, dto.getItems());
        }

        DeliveryChallan savedDeliveryChallan = deliveryChallanRepository.save(deliveryChallan);
        return mapToResponseDTO(savedDeliveryChallan);
    }

    @Transactional
    public DeliveryChallanResponseDTO convertFromSaleOrder(Long saleOrderId, DeliveryChallanRequestDTO requestDTO) {
        DeliveryChallanDTO dto = requestDTO != null ? convertRequestToDTO(requestDTO) : null;
        SaleOrder saleOrder = saleOrderRepository.findById(saleOrderId)
                .orElseThrow(() -> new EntityNotFoundException("Sale Order not found with id: " + saleOrderId));

        // Create base DTO from SaleOrder
        DeliveryChallanDTO newDto = new DeliveryChallanDTO();
        newDto.setUserId(saleOrder.getUserId());
        newDto.setCustomerName(saleOrder.getCustomerName());
        newDto.setStateOfSupply(saleOrder.getStateOfSupply());
        newDto.setDescription(saleOrder.getDescription());
        newDto.setImage(saleOrder.getImage());
        newDto.setDate(saleOrder.getDate());
        newDto.setDueDate(saleOrder.getDueDate());

        if (dto != null) {
            if (dto.getCustomerName() != null) newDto.setCustomerName(dto.getCustomerName());
            if (dto.getDescription() != null) newDto.setDescription(dto.getDescription());
            if (dto.getDate() != null) newDto.setDate(dto.getDate());
            if (dto.getDueDate() != null) newDto.setDueDate(dto.getDueDate());
            newDto.setRefPrefix(dto.getRefPrefix());
        }

        if (saleOrder.getItems() != null) {
            List<DeliveryChallanItemDTO> itemDTOs = saleOrder.getItems().stream().map(soItem -> {
                DeliveryChallanItemDTO itemDTO = new DeliveryChallanItemDTO();
                itemDTO.setItemName(soItem.getItemName());
                itemDTO.setQuantity(soItem.getQuantity());
                itemDTO.setUnit(soItem.getUnit());
                itemDTO.setRate(soItem.getRate());
                itemDTO.setTaxIncluded(soItem.getTaxIncluded());
                return itemDTO;
            }).collect(Collectors.toList());
            newDto.setItems(itemDTOs);
        }

        DeliveryChallanResponseDTO response = createDeliveryChallan(convertDTOToRequest(newDto));
        return response;
    }

    public List<DeliveryChallanResponseDTO> getDeliveryChallansByUser(Long userId) {
        return deliveryChallanRepository.findByUserId(userId).stream()
                .map(this::mapToResponseDTO)
                .collect(Collectors.toList());
    }

    public Optional<DeliveryChallanResponseDTO> getDeliveryChallanById(Long id, Long userId) {
        return deliveryChallanRepository.findById(id)
                .filter(dc -> dc.getUserId().equals(userId))
                .map(this::mapToResponseDTO);
    }

    @Transactional
    public void deleteDeliveryChallan(Long id, Long userId) {
        DeliveryChallan deliveryChallan = deliveryChallanRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Delivery Challan not found"));

        if (!deliveryChallan.getUserId().equals(userId)) {
            throw new AccessDeniedException("Access denied");
        }
        deliveryChallanRepository.delete(deliveryChallan);
    }

    private void updateEntityCommonFields(DeliveryChallan entity, DeliveryChallanDTO dto) {
        if (dto.getStateOfSupply() != null) entity.setStateOfSupply(dto.getStateOfSupply());
        if (dto.getDescription() != null) entity.setDescription(dto.getDescription());
        if (dto.getImage() != null) entity.setImage(dto.getImage());
        if (dto.getDate() != null) entity.setDate(dto.getDate());
        if (dto.getDueDate() != null) entity.setDueDate(dto.getDueDate());
        if (dto.getAmount() != null) entity.setAmount(dto.getAmount());
    }

    private void processItemsAndTotal(DeliveryChallan deliveryChallan, List<DeliveryChallanItemDTO> itemDTOs) {
        if (itemDTOs == null || itemDTOs.isEmpty()) {
            if (deliveryChallan.getAmount() == null) deliveryChallan.setAmount(BigDecimal.ZERO);
            return;
        }

        BigDecimal calculatedTotal = BigDecimal.ZERO;

        for (DeliveryChallanItemDTO itemDTO : itemDTOs) {
            DeliveryChallanItem item = new DeliveryChallanItem();
            item.setDeliveryChallan(deliveryChallan); // Set Parent Reference
            item.setItemName(itemDTO.getItemName());
            item.setUnit(itemDTO.getUnit());

            BigDecimal qty = itemDTO.getQuantity() != null ? itemDTO.getQuantity() : BigDecimal.ZERO;
            BigDecimal rate = itemDTO.getRate() != null ? itemDTO.getRate() : BigDecimal.ZERO;

            item.setQuantity(qty);
            item.setRate(rate);
            item.setTaxIncluded(Boolean.TRUE.equals(itemDTO.getTaxIncluded()));

            BigDecimal itemAmount = rate.multiply(qty);
            item.setAmount(itemAmount);

            calculatedTotal = calculatedTotal.add(itemAmount);
            deliveryChallan.getItems().add(item);
        }
        if (deliveryChallan.getAmount() == null || deliveryChallan.getAmount().compareTo(BigDecimal.ZERO) == 0) {
            deliveryChallan.setAmount(calculatedTotal);
        }
    }

    private DeliveryChallanResponseDTO mapToResponseDTO(DeliveryChallan entity) {
        List<DeliveryChallanItemResponseDTO> items = Optional.ofNullable(entity.getItems())
                .orElse(Collections.emptyList())
                .stream()
                .map(item -> DeliveryChallanItemResponseDTO.builder()
                        .id(item.getId())
                        .itemName(item.getItemName())
                        .quantity(item.getQuantity())
                        .unit(item.getUnit())
                        .rate(item.getRate())
                        .taxIncluded(item.getTaxIncluded())
                        .amount(item.getAmount())
                        .build())
                .collect(Collectors.toList());

        return DeliveryChallanResponseDTO.builder()
                .id(entity.getId())
                .refNo(entity.getRefNo())
                .refPrefix(entity.getRefPrefix())
                .customerName(entity.getCustomerName())
                .amount(entity.getAmount())
                .stateOfSupply(entity.getStateOfSupply())
                .description(entity.getDescription())
                .image(entity.getImage())
                .date(entity.getDate())
                .dueDate(entity.getDueDate())
                .userId(entity.getUserId())
                .items(items)
                .build();
    }

    private DeliveryChallanDTO convertRequestToDTO(DeliveryChallanRequestDTO requestDTO) {
        DeliveryChallanDTO dto = new DeliveryChallanDTO();
        dto.setCustomerName(requestDTO.getCustomerName());
        dto.setUserId(requestDTO.getUserId());
        dto.setRefPrefix(requestDTO.getRefPrefix());
        dto.setStateOfSupply(requestDTO.getStateOfSupply());
        dto.setDescription(requestDTO.getDescription());
        dto.setImage(requestDTO.getImage());
        dto.setDate(requestDTO.getDate());
        dto.setDueDate(requestDTO.getDueDate());
        dto.setAmount(requestDTO.getAmount());

        if (requestDTO.getItems() != null) {
            List<DeliveryChallanItemDTO> items = requestDTO.getItems().stream()
                    .map(item -> {
                        DeliveryChallanItemDTO itemDTO = new DeliveryChallanItemDTO();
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

    private DeliveryChallanRequestDTO convertDTOToRequest(DeliveryChallanDTO dto) {
        DeliveryChallanRequestDTO requestDTO = DeliveryChallanRequestDTO.builder()
                .customerName(dto.getCustomerName())
                .userId(dto.getUserId())
                .refPrefix(dto.getRefPrefix())
                .stateOfSupply(dto.getStateOfSupply())
                .description(dto.getDescription())
                .image(dto.getImage())
                .date(dto.getDate())
                .dueDate(dto.getDueDate())
                .amount(dto.getAmount())
                .build();

        if (dto.getItems() != null) {
            List<DeliveryChallanItemRequestDTO> items = dto.getItems().stream()
                    .map(item -> DeliveryChallanItemRequestDTO.builder()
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

    private String generateNextRefNo(Long userId, String prefix) {
        return deliveryChallanRepository.findTopByUserIdOrderByIdDesc(userId)
                .map(lastChallan -> {
                    String lastRefNo = lastChallan.getRefNo();
                    long nextNumber = 1;

                    if (lastRefNo != null) {
                        Matcher matcher = NUMERIC_PART_PATTERN.matcher(lastRefNo);
                        if (matcher.find()) {
                            try {
                                nextNumber = Long.parseLong(matcher.group()) + 1;
                            } catch (NumberFormatException e) {
                                nextNumber = lastChallan.getId() + 1;
                            }
                        } else {
                            nextNumber = lastChallan.getId() + 1;
                        }
                    }
                    return prefix.trim().toUpperCase() + "-" + nextNumber;
                })
                .orElse(prefix.trim().toUpperCase() + "-1");
    }
}