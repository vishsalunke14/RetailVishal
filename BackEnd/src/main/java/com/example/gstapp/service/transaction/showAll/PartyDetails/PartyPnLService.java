package com.example.gstapp.service.transaction.showAll.PartyDetails;

import com.example.gstapp.dto.transaction.showAll.PartDetails.PartyPnLDTO;
import com.example.gstapp.repository.customer.SupplierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.BigInteger;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PartyPnLService {

    private final SupplierRepository supplierRepository;

    public List<PartyPnLDTO> getPartyWisePnL(Long userId, LocalDateTime startDate, LocalDateTime endDate) {
        List<Map<String, Object>> results = supplierRepository.findPartyWisePnL(userId, startDate, endDate);

        return results.stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    public PartyPnLDTO getPartyPnLById(Long supplierId, Long userId, LocalDateTime startDate, LocalDateTime endDate) {
        Map<String, Object> result = supplierRepository.findPartyPnLById(supplierId, userId, startDate, endDate);

        if (result == null || result.isEmpty()) {
            throw new RuntimeException("Supplier not found or no data available");
        }

        return mapToDTO(result);
    }

    public List<PartyPnLDTO> getCurrentYearPartyPnL(Long userId) {
        LocalDateTime startDate = getFinancialYearStart();
        LocalDateTime endDate = LocalDateTime.now();

        return getPartyWisePnL(userId, startDate, endDate);
    }

    private PartyPnLDTO mapToDTO(Map<String, Object> result) {
        Long supplierId = result.get("supplierId") instanceof BigInteger
                ? ((BigInteger) result.get("supplierId")).longValue()
                : (Long) result.get("supplierId");

        PartyPnLDTO dto = PartyPnLDTO.builder()
                .supplierId(supplierId)
                .supplierName((String) result.get("supplierName"))
                .email((String) result.get("email"))
                .phone((String) result.get("phone"))
                .gstin((String) result.get("gstin"))
                .openingBalance(convertToBigDecimal(result.get("openingBalance")))
                .totalPurchases(convertToBigDecimal(result.get("totalPurchases")))
                .totalSales(convertToBigDecimal(result.get("totalSales")))
                .totalPayments(convertToBigDecimal(result.get("totalPayments")))
                .totalReceipts(convertToBigDecimal(result.get("totalReceipts")))
                // Transaction counts
                .purchaseCount(convertToInteger(result.get("purchaseCount")))
                .saleCount(convertToInteger(result.get("saleCount")))
                .paymentCount(convertToInteger(result.get("paymentCount")))
                .receiptCount(convertToInteger(result.get("receiptCount")))
                .build();

        dto.calculateAll();

        return dto;
    }

    private BigDecimal convertToBigDecimal(Object value) {
        if (value == null) {
            return BigDecimal.ZERO;
        }
        if (value instanceof BigDecimal) {
            return (BigDecimal) value;
        }
        if (value instanceof Number) {
            return new BigDecimal(value.toString());
        }
        return BigDecimal.ZERO;
    }

    private Integer convertToInteger(Object value) {
        if (value == null) {
            return 0;
        }
        if (value instanceof Integer) {
            return (Integer) value;
        }
        if (value instanceof BigInteger) {
            return ((BigInteger) value).intValue();
        }
        if (value instanceof Long) {
            return ((Long) value).intValue();
        }
        if (value instanceof Number) {
            return ((Number) value).intValue();
        }
        return 0;
    }

    private LocalDateTime getFinancialYearStart() {
        LocalDateTime now = LocalDateTime.now();
        int year = now.getMonthValue() >= 4 ? now.getYear() : now.getYear() - 1;
        return LocalDateTime.of(year, 4, 1, 0, 0);
    }
}