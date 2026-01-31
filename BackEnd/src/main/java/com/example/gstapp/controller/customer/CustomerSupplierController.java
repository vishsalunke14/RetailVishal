package com.example.gstapp.controller.customer;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.gstapp.dto.customer.*;
import com.example.gstapp.service.customer.CustomerSupplierService;
import com.example.gstapp.service.authentication.SecurityService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class CustomerSupplierController {

    private final CustomerSupplierService service;
    private final SecurityService securityService;

    // ------------------- CUSTOMERS -------------------

    @PostMapping("/customers")
    public ResponseEntity<CustomerResponseDTO> createCustomer(
            @Valid @RequestBody CustomerRequestDTO requestDTO
    ) {
        Long userId = securityService.getCurrentUserId();
        log.info("Creating customer for userId={}, name={}, phone={}", userId, requestDTO.getName(), requestDTO.getPhone());
        requestDTO.setUserId(userId);
        CustomerResponseDTO customer = service.createCustomer(requestDTO);
        return ResponseEntity.ok(customer);
    }

    @GetMapping("/customers")
    public ResponseEntity<List<CustomerResponseDTO>> getCustomers() {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting customers for userId={}", userId);
        List<CustomerResponseDTO> customers = service.getCustomersByUserId(userId);
        return ResponseEntity.ok(customers);
    }

    @GetMapping("/customers/{id}")
    public ResponseEntity<CustomerResponseDTO> getCustomerById(@PathVariable Long id) {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting customer by id={} for userId={}", id, userId);
        CustomerResponseDTO customer = service.getCustomerByIdAndUser(id, userId);
        return ResponseEntity.ok(customer);
    }

    @PutMapping("/customers/{id}")
    public ResponseEntity<CustomerResponseDTO> updateCustomer(
            @PathVariable Long id,
            @Valid @RequestBody CustomerRequestDTO requestDTO
    ) {
        Long userId = securityService.getCurrentUserId();
        log.info("Updating customer id={} for userId={}", id, userId);
        requestDTO.setUserId(userId);
        CustomerResponseDTO updated = service.updateCustomer(id, userId, requestDTO);
        return ResponseEntity.ok(updated);
    }
   
    @PostMapping("/suppliers")
    public ResponseEntity<SupplierResponseDTO> createSupplier(@Valid @RequestBody SupplierRequestDTO requestDTO) {
        Long userId = securityService.getCurrentUserId();
        log.info("Creating supplier for userId={}, supplier={}", userId, requestDTO.getName());
        requestDTO.setUserId(userId);
        SupplierResponseDTO created = service.createSupplier(requestDTO);
        return ResponseEntity.ok(created);
    }

    @GetMapping("/suppliers")
    public ResponseEntity<List<SupplierResponseDTO>> getSuppliers() {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting suppliers for userId={}", userId);
        List<SupplierResponseDTO> suppliers = service.getSuppliersByUserId(userId);
        return ResponseEntity.ok(suppliers);
    }

    @GetMapping("/suppliers/{id}")
    public ResponseEntity<SupplierResponseDTO> getSupplierById(@PathVariable Long id) {
        Long userId = securityService.getCurrentUserId();
        log.info("Getting supplier by id={} for userId={}", id, userId);
        SupplierResponseDTO supplier = service.getSupplierByIdAndUser(id, userId);
        return ResponseEntity.ok(supplier);
    }

    @PutMapping("/suppliers/{id}")
    public ResponseEntity<SupplierResponseDTO> updateSupplier(
            @PathVariable Long id,
            @Valid @RequestBody SupplierRequestDTO requestDTO
    ) {
        Long userId = securityService.getCurrentUserId();
        log.info("Updating supplier id={} for userId={}", id, userId);
        requestDTO.setUserId(userId);
        SupplierResponseDTO updated = service.updateSupplier(id, userId, requestDTO);
        return ResponseEntity.ok(updated);
    }
}