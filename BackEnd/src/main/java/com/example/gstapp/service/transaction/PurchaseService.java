package com.example.gstapp.service.transaction;

import com.example.gstapp.dto.inventory.ItemResponseDTO;
import com.example.gstapp.dto.transaction.*;
import com.example.gstapp.model.customer.Customer;
import com.example.gstapp.model.customer.Supplier;
import com.example.gstapp.model.inventory.Item;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.model.purchase.Purchase;
import com.example.gstapp.repository.customer.CustomerRepository;
import com.example.gstapp.repository.customer.SupplierRepository;
import com.example.gstapp.repository.inventory.ItemRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import com.example.gstapp.repository.transaction.PurchaseRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PurchaseService {

    private final PurchaseRepository purchaseRepository;
    private final CustomerRepository customerRepository;
    private final ItemRepository itemRepository;
    private final UserRepository userRepository;
    private final SupplierRepository supplierRepository;

    @Transactional
    public PurchaseResponseDTO createPurchase(PurchaseDTO dto) {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (dto.getSupplier() == null || dto.getSupplier().getName() == null || dto.getSupplier().getName().trim().isEmpty()) {
            throw new RuntimeException("supplier name is required");
        }

        if (purchaseRepository.existsByBillNoAndUserId(dto.getBillNo(), user.getId())) {
            throw new RuntimeException("Bill number already exists");
        }
        Supplier supplier = findOrCreateCustomer(dto.getSupplier(), user);
        List<Item> purchaseItems = new ArrayList<>();
        BigDecimal calculatedTotal = BigDecimal.ZERO;

        if (dto.getItems() != null && !dto.getItems().isEmpty()) {
            for (ItemInfoDTO itemDTO : dto.getItems()) {
                Item item = findOrCreateItem(itemDTO, user);
                item.setQuantity(itemDTO.getQuantity() != null ? itemDTO.getQuantity() : 1);
                item.setPurchasePrice(itemDTO.getPurchasePrice() != null ? itemDTO.getPurchasePrice() : BigDecimal.ZERO);
                item.setTaxRate(itemDTO.getTaxRate() != null ? itemDTO.getTaxRate() : BigDecimal.ZERO);
                item = itemRepository.save(item);

                purchaseItems.add(item);
                BigDecimal itemTotal = item.getFinalPrice() != null ? item.getFinalPrice() : BigDecimal.ZERO;
                calculatedTotal = calculatedTotal.add(itemTotal);
            }
        }

        Purchase purchase = Purchase.builder()
                .billNo(dto.getBillNo())
                .purchaseDate(dto.getPurchaseDate() != null ? dto.getPurchaseDate() : LocalDate.now())
                .supplier(supplier)
                .user(user)
                .items(purchaseItems)
                .totalAmount(calculatedTotal)
                .build();
        Purchase savedPurchase = purchaseRepository.save(purchase);

        return convertToResponseDTO(savedPurchase);
    }

    private Supplier findOrCreateCustomer(SupplierInfoDTO dto, User user) {
        if (dto.getId() != null) {
            log.info("Customer id :{}",dto.getId());
            return supplierRepository.findById(dto.getId())
                    .orElseThrow(() -> new RuntimeException("Customer not found"));
        } else {
            if (dto.getPhone() != null && !dto.getPhone().trim().isEmpty()) {
                return supplierRepository.findByPhoneAndUserId(dto.getPhone(), user.getId())
                        .orElseGet(() -> createNewCustomer(dto, user));
            } else {
                return createNewCustomer(dto, user);
            }
        }
    }

    private Supplier createNewCustomer(SupplierInfoDTO dto, User user) {
        Supplier newCustomer = Supplier.builder()
                .name(dto.getName())
                .phone(dto.getPhone())
                .address(dto.getAddress())
                .email(dto.getEmail())
                .gstin(dto.getGstin())
                .user(user)
                .build();
        return supplierRepository.save(newCustomer);
    }

    private Item findOrCreateItem(ItemInfoDTO dto, User user) {
        if (dto.getId() != null) {
            Item existingItem = itemRepository.findById(dto.getId())
                    .orElseThrow(() -> new RuntimeException("Item not found with id: " + dto.getId()));
            if (dto.getQuantity() != null) {
                existingItem.setQuantity(dto.getQuantity());
            }
            if (dto.getPurchasePrice() != null) {
                existingItem.setPurchasePrice(dto.getPurchasePrice());
            }
            if (dto.getPrimaryUnit() != null) {
                existingItem.setPrimaryUnit(dto.getPrimaryUnit());
            }
            if (dto.getTaxRate() != null) {
                existingItem.setTaxRate(dto.getTaxRate());
            }
            if (dto.getHsnSacCode() != null) {
                existingItem.setHsnSacCode(dto.getHsnSacCode());
            }

            return existingItem;
        } else {
            Item newItem = new Item();
            newItem.setUser(user);
            newItem.setName(dto.getName() != null ? dto.getName() : "Unnamed Item");
            newItem.setCode(dto.getCode());
            newItem.setQuantity(dto.getQuantity() != null ? dto.getQuantity() : 1);
            newItem.setPrimaryUnit(dto.getPrimaryUnit() != null ? dto.getPrimaryUnit() : "Unit");
            newItem.setPurchasePrice(dto.getPurchasePrice() != null ? dto.getPurchasePrice() : BigDecimal.ZERO);
            newItem.setSalePrice(dto.getSalePrice() != null ? dto.getSalePrice() : dto.getPurchasePrice());
            newItem.setSalePriceMode(dto.getSalePriceMode() != null ? dto.getSalePriceMode() : "WITHOUT_TAX");
            newItem.setTaxRate(dto.getTaxRate() != null ? dto.getTaxRate() : BigDecimal.ZERO);
            newItem.setTaxType(dto.getTaxType());
            newItem.setHsnSacCode(dto.getHsnSacCode());
            return itemRepository.save(newItem);
        }
    }

    @Transactional(readOnly = true)
    public List<PurchaseResponseDTO> getAllPurchases() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        return purchaseRepository.findByUserId(user.getId()).stream()
                .map(this::convertToResponseDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public PurchaseResponseDTO getPurchaseById(Long id) {
        Purchase purchase = purchaseRepository.findByIdWithRelations(id)
                .orElseThrow(() -> new RuntimeException("Purchase not found"));
        return convertToResponseDTO(purchase);
    }

    @Transactional
    public void deletePurchase(Long id) {
        purchaseRepository.deleteById(id);
    }

    public List<CustomerResponseDTO> searchCustomers(String query) {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<Customer> customers;
        if (query == null || query.trim().isEmpty()) {
            customers = customerRepository.findByUserId(user.getId());
        } else {
            customers = customerRepository.findByUserIdAndNameContainingIgnoreCase(user.getId(), query);
        }

        return customers.stream()
                .map(customer -> CustomerResponseDTO.builder()
                        .id(customer.getId())
                        .name(customer.getName())
                        .phone(customer.getPhone())
                        .email(customer.getEmail())
                        .build())
                .collect(Collectors.toList());
    }
    public List<ItemResponseDTO> searchItems(String query) {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<Item> items;
        if (query == null || query.trim().isEmpty()) {
            items = itemRepository.findByUserId(user.getId());
        } else {
            items = itemRepository.findByUserIdAndNameContainingIgnoreCase(user.getId(), query);
        }

        return items.stream()
                .map(ItemResponseDTO::new)
                .collect(Collectors.toList());
    }

    private PurchaseResponseDTO convertToResponseDTO(Purchase purchase) {
        CustomerResponseDTO customerDTO = CustomerResponseDTO.builder()
                .id(purchase.getSupplier().getId())
                .name(purchase.getSupplier().getName())
                .phone(purchase.getSupplier().getPhone())
                .email(purchase.getSupplier().getEmail())
                .build();

        List<com.example.gstapp.dto.transaction.ItemResponseDTO> itemDTOs = purchase.getItems().stream()
                .map(item -> com.example.gstapp.dto.transaction.ItemResponseDTO.builder()
                        .id(item.getId())
                        .name(item.getName())
                        .code(item.getCode())
                        .quantity(item.getQuantity())
                        .finalPrice(item.getFinalPrice())
                        .purchasePrice(item.getPurchasePrice())
                        .primaryUnit(item.getPrimaryUnit())
                        .taxRate(item.getTaxRate())
                        .hsnSacCode(item.getHsnSacCode())
                        .build())
                .collect(Collectors.toList());

        return PurchaseResponseDTO.builder()
                .id(purchase.getId())
                .billNo(purchase.getBillNo())
                .purchaseDate(purchase.getPurchaseDate())
                .customer(customerDTO)
                .items(itemDTOs)
                .totalAmount(purchase.getTotalAmount())
                .build();
    }
}