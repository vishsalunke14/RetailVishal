package com.example.gstapp.service.customer;

import java.util.List;
import java.util.Optional;
import java.math.BigDecimal;
import java.util.stream.Collectors;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.gstapp.dto.customer.*;
import com.example.gstapp.model.customer.Customer;
import com.example.gstapp.model.customer.Supplier;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.customer.CustomerRepository;
import com.example.gstapp.repository.customer.SupplierRepository;
import com.example.gstapp.repository.authentication.UserRepository;

@Service
@RequiredArgsConstructor
public class CustomerSupplierService {

    private final CustomerRepository customerRepository;
    private final SupplierRepository supplierRepository;
    private final UserRepository userRepository;

    // ------------------- CUSTOMER -------------------

    public Customer findOrCreateCustomer(Long userId, String name, String phone, String email) {
        if (name == null || name.isEmpty() || phone == null || phone.isEmpty()) {
            throw new RuntimeException("Customer name and phone are mandatory");
        }

        List<Customer> existingCustomers = customerRepository.findByPhoneAndUser_Id(phone, userId);
        if (!existingCustomers.isEmpty()) {
            return existingCustomers.get(0);
        }
        
        Customer customer = new Customer();
        customer.setName(name);
        customer.setPhone(phone);
        customer.setEmail(email);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        customer.setUser(user);

        return customerRepository.save(customer);
    }

    @Transactional
    public CustomerResponseDTO createCustomer(CustomerRequestDTO requestDTO) {
        User user = userRepository.findById(requestDTO.getUserId())
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Check if customer already exists
        List<Customer> existing = customerRepository.findByPhoneAndUser_Id(requestDTO.getPhone(), requestDTO.getUserId());
        
        if (!existing.isEmpty()) {
            return mapToCustomerResponseDTO(existing.get(0));
        }

        Customer customer = Customer.builder()
                .name(requestDTO.getName())
                .phone(requestDTO.getPhone())
                .email(requestDTO.getEmail())
                .address(requestDTO.getAddress())
                .gstin(requestDTO.getGstin())
                .balance(requestDTO.getBalance() != null ? requestDTO.getBalance() : BigDecimal.ZERO)
                .user(user)
                .build();

        Customer saved = customerRepository.save(customer);
        return mapToCustomerResponseDTO(saved);
    }

    public List<CustomerResponseDTO> getCustomersByUserId(Long userId) {
        return customerRepository.findByUserId(userId).stream()
                .map(this::mapToCustomerResponseDTO)
                .collect(Collectors.toList());
    }

    public CustomerResponseDTO getCustomerByIdAndUser(Long id, Long userId) {
        Customer customer = customerRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new RuntimeException("Customer not found"));
        return mapToCustomerResponseDTO(customer);
    }

    @Transactional
    public CustomerResponseDTO updateCustomer(Long id, Long userId, CustomerRequestDTO requestDTO) {
        Customer existing = customerRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new RuntimeException("Customer not found"));

        if (requestDTO.getName() != null) existing.setName(requestDTO.getName());
        if (requestDTO.getPhone() != null) existing.setPhone(requestDTO.getPhone());
        if (requestDTO.getEmail() != null) existing.setEmail(requestDTO.getEmail());
        if (requestDTO.getAddress() != null) existing.setAddress(requestDTO.getAddress());
        if (requestDTO.getGstin() != null) existing.setGstin(requestDTO.getGstin());
        if (requestDTO.getBalance() != null) existing.setBalance(requestDTO.getBalance());

        Customer updated = customerRepository.save(existing);
        return mapToCustomerResponseDTO(updated);
    }

    private CustomerResponseDTO mapToCustomerResponseDTO(Customer customer) {
        return CustomerResponseDTO.builder()
                .id(customer.getId())
                .name(customer.getName())
                .phone(customer.getPhone())
                .email(customer.getEmail())
                .address(customer.getAddress())
                .gstin(customer.getGstin())
                .balance(customer.getBalance())
                .userId(customer.getUser().getId())
                .createdAt(customer.getCreatedAt())
                .build();
    }

    // ------------------- SUPPLIER -------------------

    public Supplier findOrCreateSupplier(Long userId, String name, String phone, String email, String address, String gstin, String state, String paymentStatus, BigDecimal openingBalance, String gstType) {
        if (name == null || name.isEmpty() || phone == null || phone.isEmpty()) {
            throw new RuntimeException("Supplier name and phone are mandatory");
        }

        return supplierRepository.findByPhoneAndUserId(phone, userId)
                .orElseGet(() -> {
                    Supplier supplier = new Supplier();
                    supplier.setName(name);
                    supplier.setPhone(phone);
                    supplier.setEmail(email);
                    supplier.setAddress(address);
                    supplier.setGstin(gstin);
                    supplier.setState(state);   
                    supplier.setPaymentStatus(paymentStatus);
                    supplier.setOpeningBalance(openingBalance);
                    supplier.setGstType(gstType);

                    User user = userRepository.findById(userId)
                            .orElseThrow(() -> new RuntimeException("User not found"));
                    supplier.setUser(user);

                    return supplierRepository.save(supplier);
                });
    }

    @Transactional
    public SupplierResponseDTO createSupplier(SupplierRequestDTO requestDTO) {
        User user = userRepository.findById(requestDTO.getUserId())
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Check if email exists for this user (if email is provided)
        if (requestDTO.getEmail() != null && !requestDTO.getEmail().trim().isEmpty()) {
            // Check if supplier with this email exists for this user
            Optional<Supplier> existingByEmail = supplierRepository.findByEmailAndUser_Id(requestDTO.getEmail(), requestDTO.getUserId());
            if (existingByEmail.isPresent()) {
                throw new RuntimeException("Supplier with this email already exists for your account");
            }
        }

        // Check if phone exists for this user
        if (requestDTO.getPhone() != null && !requestDTO.getPhone().trim().isEmpty()) {
            Optional<Supplier> existingByPhone = supplierRepository.findByPhoneAndUserId(requestDTO.getPhone(), requestDTO.getUserId());
            if (existingByPhone.isPresent()) {
                throw new RuntimeException("Supplier with this phone already exists for your account");
            }
        }

        Supplier supplier = Supplier.builder()
                .name(requestDTO.getName())
                .email(requestDTO.getEmail())
                .phone(requestDTO.getPhone())
                .address(requestDTO.getAddress())
                .gstin(requestDTO.getGstin())
                .state(requestDTO.getState())
                .paymentStatus(requestDTO.getPaymentStatus())
                .openingBalance(requestDTO.getOpeningBalance() != null ? requestDTO.getOpeningBalance() : BigDecimal.ZERO)
                .gstType(requestDTO.getGstType())
                .user(user)
                .build();

        Supplier saved = supplierRepository.save(supplier);
        return mapToSupplierResponseDTO(saved);
    }

    public List<SupplierResponseDTO> getSuppliersByUserId(Long userId) {
        return supplierRepository.findByUserId(userId).stream()
                .map(this::mapToSupplierResponseDTO)
                .collect(Collectors.toList());
    }

    public SupplierResponseDTO getSupplierByIdAndUser(Long id, Long userId) {
        Supplier supplier = supplierRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new RuntimeException("Supplier not found"));
        return mapToSupplierResponseDTO(supplier);
    }

    @Transactional
    public SupplierResponseDTO updateSupplier(Long id, Long userId, SupplierRequestDTO requestDTO) {
        Supplier existing = supplierRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new RuntimeException("Supplier not found"));

        if (requestDTO.getName() != null) existing.setName(requestDTO.getName());
        if (requestDTO.getPhone() != null) existing.setPhone(requestDTO.getPhone());
        if (requestDTO.getEmail() != null) existing.setEmail(requestDTO.getEmail());
        if (requestDTO.getAddress() != null) existing.setAddress(requestDTO.getAddress());
        if (requestDTO.getGstin() != null) existing.setGstin(requestDTO.getGstin());
        if (requestDTO.getState() != null) existing.setState(requestDTO.getState());
        if (requestDTO.getPaymentStatus() != null) existing.setPaymentStatus(requestDTO.getPaymentStatus());
        if (requestDTO.getOpeningBalance() != null) existing.setOpeningBalance(requestDTO.getOpeningBalance());
        if (requestDTO.getGstType() != null) existing.setGstType(requestDTO.getGstType());

        Supplier updated = supplierRepository.save(existing);
        return mapToSupplierResponseDTO(updated);
    }

    private SupplierResponseDTO mapToSupplierResponseDTO(Supplier supplier) {
        return SupplierResponseDTO.builder()
                .id(supplier.getId())
                .name(supplier.getName())
                .email(supplier.getEmail())
                .phone(supplier.getPhone())
                .address(supplier.getAddress())
                .gstin(supplier.getGstin())
                .state(supplier.getState())
                .paymentStatus(supplier.getPaymentStatus())
                .openingBalance(supplier.getOpeningBalance())
                .gstType(supplier.getGstType())
                .userId(supplier.getUser().getId())
                .createdAt(supplier.getCreatedAt())
                .build();
    }


    public boolean existsByPhoneNumberAndUserId(String phoneNumber, Long id) {
        return supplierRepository.existsByPhoneAndUserId(phoneNumber, id);
    }
}
