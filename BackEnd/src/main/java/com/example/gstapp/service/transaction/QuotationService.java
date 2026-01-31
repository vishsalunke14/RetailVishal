package com.example.gstapp.service.transaction;

import com.example.gstapp.dto.transaction.QuotationDTO;
import com.example.gstapp.dto.transaction.QuotationItemDTO;
import com.example.gstapp.dto.transaction.QuotationRequestDTO;
import com.example.gstapp.dto.transaction.QuotationResponseDTO;
import com.example.gstapp.dto.transaction.QuotationItemRequestDTO;
import com.example.gstapp.dto.transaction.QuotationItemResponseDTO;
import com.example.gstapp.model.customer.Customer;
import com.example.gstapp.model.transaction.Quotation;
import com.example.gstapp.model.transaction.QuotationItem;
import com.example.gstapp.repository.customer.CustomerRepository;
import com.example.gstapp.repository.transaction.QuotationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class QuotationService {

    private final QuotationRepository quotationRepository;
    private final CustomerRepository customerRepository;

    @Transactional
    public QuotationResponseDTO createQuotation(QuotationRequestDTO requestDTO) {
        QuotationDTO dto = convertRequestToDTO(requestDTO);
        Quotation quotation = new Quotation();
        quotation.setCustomerName(dto.getCustomerName());
        if (dto.getCustomerName() != null && !dto.getCustomerName().isEmpty()) {
            Optional<Customer> customerOpt = customerRepository.findByNameAndUserId(
                dto.getCustomerName(), dto.getUserId());
            if (customerOpt.isPresent()) {
                Customer customer = customerOpt.get();
                quotation.setCustomerBalance(customer.getBalance());
            } else {
                quotation.setCustomerBalance(dto.getCustomerBalance() != null ? 
                    dto.getCustomerBalance() : BigDecimal.ZERO);
            }
        } else {
            quotation.setCustomerBalance(BigDecimal.ZERO);
        }

        String prefix = dto.getRefPrefix();
        if (prefix == null || prefix.trim().isEmpty()) {
            prefix = getDefaultPrefix(); // Default: "QUO"
        }
        String refNo = generateNextRefNo(dto.getUserId(), prefix);
        quotation.setRefNo(refNo);
        quotation.setRefPrefix(prefix);

        quotation.setAmount(dto.getAmount() != null ? dto.getAmount() : BigDecimal.ZERO);
        quotation.setStateOfSupply(dto.getStateOfSupply());
        quotation.setDescription(dto.getDescription());
        quotation.setImage(dto.getImage());
        quotation.setDate(dto.getDate());
        quotation.setUserId(dto.getUserId());

        List<QuotationItem> quotationItems = new ArrayList<>();
        BigDecimal totalAmount = BigDecimal.ZERO;

        // Process items
        if (dto.getItems() != null && !dto.getItems().isEmpty()) {
            for (QuotationItemDTO itemDTO : dto.getItems()) {
                QuotationItem item = new QuotationItem();
                item.setQuotation(quotation);
                item.setItemName(itemDTO.getItemName());
                item.setQuantity(itemDTO.getQuantity() != null ? itemDTO.getQuantity() : BigDecimal.ZERO);
                item.setUnit(itemDTO.getUnit());
                item.setRate(itemDTO.getRate() != null ? itemDTO.getRate() : BigDecimal.ZERO);
                item.setTaxIncluded(itemDTO.getTaxIncluded() != null ? itemDTO.getTaxIncluded() : false);
                
                // Calculate amount: rate * quantity
                BigDecimal itemAmount = item.getRate().multiply(item.getQuantity());
                item.setAmount(itemAmount);
                
                totalAmount = totalAmount.add(itemAmount);
                quotationItems.add(item);
            }
        }

        // If amount is not provided or is zero, use calculated total from items
        if (quotation.getAmount().compareTo(BigDecimal.ZERO) == 0) {
            quotation.setAmount(totalAmount);
        }

        quotation.setItems(quotationItems);
        Quotation savedQuotation = quotationRepository.save(quotation);

        return mapToResponseDTO(savedQuotation);
    }

    public List<QuotationResponseDTO> getQuotationsByUser(Long userId) {
        return quotationRepository.findByUserId(userId).stream()
                .map(this::mapToResponseDTO)
                .collect(Collectors.toList());
    }

    public Optional<QuotationResponseDTO> getQuotationById(Long id, Long userId) {
        Optional<Quotation> quotationOpt = quotationRepository.findById(id);
        if (quotationOpt.isPresent() && quotationOpt.get().getUserId().equals(userId)) {
            return Optional.of(mapToResponseDTO(quotationOpt.get()));
        }
        return Optional.empty();
    }

    @Transactional
    public QuotationResponseDTO updateQuotation(Long id, QuotationRequestDTO requestDTO) throws Exception {
        QuotationDTO dto = convertRequestToDTO(requestDTO);
        Optional<Quotation> quotationOpt = quotationRepository.findById(id);
        if (quotationOpt.isEmpty()) {
            throw new Exception("Quotation not found with id: " + id);
        }
        
        Quotation quotation = quotationOpt.get();
        if (!quotation.getUserId().equals(dto.getUserId())) {
            throw new Exception("Access denied: Quotation belongs to userId " + quotation.getUserId() + 
                    " but request has userId " + dto.getUserId());
        }

        quotation.setCustomerName(dto.getCustomerName());
        if (dto.getCustomerName() != null && !dto.getCustomerName().isEmpty()) {
            Optional<Customer> customerOpt = customerRepository.findByNameAndUserId(
                dto.getCustomerName(), dto.getUserId());
            customerOpt.ifPresent(customer -> quotation.setCustomerBalance(customer.getBalance()));
        }

        if (dto.getAmount() != null) {
            quotation.setAmount(dto.getAmount());
        }
        if (dto.getStateOfSupply() != null) {
            quotation.setStateOfSupply(dto.getStateOfSupply());
        }
        if (dto.getDescription() != null) {
            quotation.setDescription(dto.getDescription());
        }
        if (dto.getImage() != null) {
            quotation.setImage(dto.getImage());
        }
        if (dto.getDate() != null) {
            quotation.setDate(dto.getDate());
        }

        quotation.getItems().clear();
        BigDecimal totalAmount = BigDecimal.ZERO;

        if (dto.getItems() != null && !dto.getItems().isEmpty()) {
            for (QuotationItemDTO itemDTO : dto.getItems()) {
                QuotationItem item = new QuotationItem();
                item.setQuotation(quotation);
                item.setItemName(itemDTO.getItemName());
                item.setQuantity(itemDTO.getQuantity() != null ? itemDTO.getQuantity() : BigDecimal.ZERO);
                item.setUnit(itemDTO.getUnit());
                item.setRate(itemDTO.getRate() != null ? itemDTO.getRate() : BigDecimal.ZERO);
                item.setTaxIncluded(itemDTO.getTaxIncluded() != null ? itemDTO.getTaxIncluded() : false);
                
                BigDecimal itemAmount = item.getRate().multiply(item.getQuantity());
                item.setAmount(itemAmount);
                totalAmount = totalAmount.add(itemAmount);
                
                quotation.getItems().add(item);
            }
        }

        if (quotation.getAmount().compareTo(BigDecimal.ZERO) == 0) {
            quotation.setAmount(totalAmount);
        }

        Quotation savedQuotation = quotationRepository.save(quotation);

        return mapToResponseDTO(savedQuotation);
    }

    @Transactional
    public void deleteQuotation(Long id, Long userId) throws Exception {
        Optional<Quotation> quotationOpt = quotationRepository.findById(id);
        if (quotationOpt.isEmpty() || !quotationOpt.get().getUserId().equals(userId)) {
            throw new Exception("Quotation not found or access denied");
        }
        quotationRepository.deleteById(id);
    }

    private String getDefaultPrefix() {
        return "QUO"; // Default prefix for Quotations
    }

    private String generateNextRefNo(Long userId, String prefix) {
        Optional<Quotation> lastQuotation = quotationRepository.findTopByUserIdOrderByIdDesc(userId);
        
        long nextNumber = 1;
        if (lastQuotation.isPresent()) {
            String lastRefNo = lastQuotation.get().getRefNo();
            if (lastRefNo != null && !lastRefNo.isEmpty()) {
                try {
                    // Extract numeric part from reference number
                    String numericPart = lastRefNo.replaceAll("[^0-9]", "");
                    if (!numericPart.isEmpty()) {
                        nextNumber = Long.parseLong(numericPart) + 1;
                    }
                } catch (Exception e) {
                    // If parsing fails, use ID-based increment
                    nextNumber = lastQuotation.get().getId() + 1;
                }
            } else {
                nextNumber = lastQuotation.get().getId() + 1;
            }
        }
        return prefix.trim().toUpperCase() + "-" + nextNumber;
    }

    /**
     * Convert RequestDTO to internal DTO
     */
    private QuotationDTO convertRequestToDTO(QuotationRequestDTO requestDTO) {
        QuotationDTO dto = new QuotationDTO();
        dto.setCustomerName(requestDTO.getCustomerName());
        dto.setCustomerBalance(requestDTO.getCustomerBalance());
        dto.setRefPrefix(requestDTO.getRefPrefix());
        dto.setAmount(requestDTO.getAmount());
        dto.setStateOfSupply(requestDTO.getStateOfSupply());
        dto.setDescription(requestDTO.getDescription());
        dto.setImage(requestDTO.getImage());
        dto.setDate(requestDTO.getDate());
        dto.setUserId(requestDTO.getUserId());

        if (requestDTO.getItems() != null) {
            List<QuotationItemDTO> items = requestDTO.getItems().stream()
                    .map(this::convertItemRequestToDTO)
                    .collect(Collectors.toList());
            dto.setItems(items);
        }

        return dto;
    }

    /**
     * Convert QuotationItemRequestDTO to QuotationItemDTO
     */
    private QuotationItemDTO convertItemRequestToDTO(QuotationItemRequestDTO requestDTO) {
        QuotationItemDTO dto = new QuotationItemDTO();
        dto.setItemName(requestDTO.getItemName());
        dto.setQuantity(requestDTO.getQuantity());
        dto.setUnit(requestDTO.getUnit());
        dto.setRate(requestDTO.getRate());
        dto.setTaxIncluded(requestDTO.getTaxIncluded());
        return dto;
    }

    /**
     * Map entity to ResponseDTO
     */
    private QuotationResponseDTO mapToResponseDTO(Quotation quotation) {
        QuotationResponseDTO responseDTO = QuotationResponseDTO.builder()
                .id(quotation.getId())
                .refNo(quotation.getRefNo())
                .refPrefix(quotation.getRefPrefix())
                .customerName(quotation.getCustomerName())
                .customerBalance(quotation.getCustomerBalance())
                .amount(quotation.getAmount())
                .stateOfSupply(quotation.getStateOfSupply())
                .description(quotation.getDescription())
                .image(quotation.getImage())
                .date(quotation.getDate())
                .userId(quotation.getUserId())
                .build();

        // Map items
        if (quotation.getItems() != null) {
            List<QuotationItemResponseDTO> items = quotation.getItems().stream()
                    .map(item -> QuotationItemResponseDTO.builder()
                            .id(item.getId())
                            .itemName(item.getItemName())
                            .quantity(item.getQuantity())
                            .unit(item.getUnit())
                            .rate(item.getRate())
                            .taxIncluded(item.getTaxIncluded())
                            .amount(item.getAmount())
                            .build())
                    .collect(Collectors.toList());
            responseDTO.setItems(items);
        }

        return responseDTO;
    }
}