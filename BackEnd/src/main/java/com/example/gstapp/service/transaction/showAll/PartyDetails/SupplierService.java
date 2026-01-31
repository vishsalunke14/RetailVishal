package com.example.gstapp.service.transaction.showAll.PartyDetails;

import com.example.gstapp.model.customer.Supplier;
import com.example.gstapp.repository.customer.SupplierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class SupplierService {

    private final SupplierRepository supplierRepository;

    public boolean existsByPhoneAndUserId(String phone, Long userId) {
        return supplierRepository.existsByPhoneAndUserId(phone, userId);
    }

    public List<Supplier> searchByPhoneOrName(String query, Long userId) {
        return supplierRepository.findByPhoneContainingOrNameContainingAndUserId(
                query, query, userId);
    }

    public Supplier createSupplier(Supplier supplier) {
        return supplierRepository.save(supplier);
    }
}