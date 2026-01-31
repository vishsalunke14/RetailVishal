package com.example.gstapp.validator;

import com.example.gstapp.dto.purchase.*;
import com.example.gstapp.repository.customer.SupplierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.Set;

import static com.example.gstapp.util.constants.ExceptionMessageConstants.*;

@Component
@RequiredArgsConstructor
public class PurchaseOrderValidator {

    private final SupplierRepository supplierRepository;

    public void validate(PurchaseOrderDTO dto, Set<Long> foundItemIds) {
        // 1. Supplier Validation
        if (dto.getSupplierId() == null) throw new IllegalArgumentException(SUPPLIER_ID_REQUIRED);

        boolean supplierExists = supplierRepository.existsByIdAndUser_Id(dto.getSupplierId(), dto.getUserId());
        if (!supplierExists) {
            throw new IllegalArgumentException(SUPPLIER_NOT_FOUND_OR_UNAUTHORIZED);
        }

        // 2. Items Validation
        if (dto.getItems() == null || dto.getItems().isEmpty()) {
            throw new IllegalArgumentException(ORDER_MUST_HAVE_AT_LEAST_ONE_ITEM);
        }

        for (PurchaseOrderItemDTO item : dto.getItems()) {
            // Check if ID was found in the bulk fetch performed by Service
            if (!foundItemIds.contains(item.getItemId())) {
                throw new IllegalArgumentException(ITEM_NOT_FOUND + item.getItemId());
            }
            if (item.getQuantity().compareTo(BigDecimal.ZERO) <= 0) {
                throw new IllegalArgumentException(QUANTITY_MUST_BE_POSITIVE);
            }
            if (item.getRate().compareTo(BigDecimal.ZERO) < 0) {
                throw new IllegalArgumentException(RATE_CANNOT_BE_NEGATIVE);
            }
        }
    }
}