package com.example.gstapp.controller.transaction.showAll.PartyDetails;

import com.example.gstapp.dto.customer.*;
import com.example.gstapp.dto.transaction.showAll.PartDetails.BulkContactImportDTO;
import com.example.gstapp.dto.transaction.showAll.PartDetails.ContactImportDTO;
import com.example.gstapp.dto.transaction.showAll.PartDetails.ContactImportResponseDTO;
import com.example.gstapp.model.customer.Supplier;
import com.example.gstapp.model.authentication.User;

import com.example.gstapp.service.authentication.SecurityService;
import com.example.gstapp.service.transaction.showAll.PartyDetails.SupplierService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/api/v1/contacts")
@RequiredArgsConstructor
public class ContactImportController {

    private final SupplierService supplierService;
    private final SecurityService securityService;

    @GetMapping("/check-phone")
    public ResponseEntity<Boolean> checkPhoneExists(@RequestParam String phone) {
        User currentUser = securityService.getCurrentUser();
        boolean exists = supplierService.existsByPhoneAndUserId(phone, currentUser.getId());
        return ResponseEntity.ok(exists);
    }

    @PostMapping("/import")
    public ResponseEntity<SupplierDTO> importContact(@Valid @RequestBody ContactImportDTO contactDTO) {
        User currentUser = securityService.getCurrentUser();

        // Check if phone already exists
        if (supplierService.existsByPhoneAndUserId(contactDTO.getPhone(), currentUser.getId())) {
            throw new RuntimeException("Supplier with this phone number already exists");
        }

        // Create supplier from contact
        Supplier supplier = Supplier.builder()
                .name(contactDTO.getName())
                .phone(contactDTO.getPhone())
                .email(contactDTO.getEmail())
                .address(contactDTO.getAddress())
                .gstin(contactDTO.getGstin())
                .state(contactDTO.getState())
                .gstType(contactDTO.getGstType())
                .paymentStatus("pay")
                .openingBalance(java.math.BigDecimal.ZERO)
                .user(currentUser)
                .build();

        Supplier savedSupplier = supplierService.createSupplier(supplier);
        return ResponseEntity.ok(convertToDTO(savedSupplier));
    }

    @PostMapping("/bulk-import")
    public ResponseEntity<ContactImportResponseDTO> bulkImportContacts(
            @Valid @RequestBody BulkContactImportDTO bulkDTO) {

        User currentUser = securityService.getCurrentUser();

        int totalContacts = bulkDTO.getContacts().size();
        int successfulImports = 0;
        int failedImports = 0;
        List<String> errors = new ArrayList<>();
        List<Long> importedSupplierIds = new ArrayList<>();

        for (ContactImportDTO contactDTO : bulkDTO.getContacts()) {
            try {
                // Check if phone already exists
                if (supplierService.existsByPhoneAndUserId(contactDTO.getPhone(), currentUser.getId())) {
                    errors.add("Supplier with phone " + contactDTO.getPhone() + " already exists");
                    failedImports++;
                    continue;
                }

                // Create supplier
                Supplier supplier = Supplier.builder()
                        .name(contactDTO.getName())
                        .phone(contactDTO.getPhone())
                        .email(contactDTO.getEmail())
                        .address(contactDTO.getAddress())
                        .gstin(contactDTO.getGstin())
                        .state(contactDTO.getState())
                        .gstType(contactDTO.getGstType())
                        .paymentStatus("pay")
                        .openingBalance(java.math.BigDecimal.ZERO)
                        .user(currentUser)
                        .build();

                Supplier savedSupplier = supplierService.createSupplier(supplier);
                importedSupplierIds.add(savedSupplier.getId());
                successfulImports++;

            } catch (Exception e) {
                errors.add("Failed to import " + contactDTO.getName() + ": " + e.getMessage());
                failedImports++;
            }
        }

        ContactImportResponseDTO response = ContactImportResponseDTO.builder()
                .totalContacts(totalContacts)
                .successfulImports(successfulImports)
                .failedImports(failedImports)
                .errors(errors)
                .importedSupplierIds(importedSupplierIds)
                .build();

        return ResponseEntity.ok(response);
    }

    @GetMapping("/search")
    public ResponseEntity<List<SupplierDTO>> searchSuppliers(@RequestParam String query) {
        User currentUser = securityService.getCurrentUser();
        List<Supplier> suppliers = supplierService.searchByPhoneOrName(query, currentUser.getId());
        List<SupplierDTO> dtos = suppliers.stream()
                .map(this::convertToDTO)
                .toList();
        return ResponseEntity.ok(dtos);
    }

    private SupplierDTO convertToDTO(Supplier supplier) {
        return SupplierDTO.builder()
                .id(supplier.getId())
                .name(supplier.getName())
                .phone(supplier.getPhone())
                .gstin(supplier.getGstin())
                .build();
    }
}