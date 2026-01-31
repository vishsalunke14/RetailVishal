package com.example.gstapp.service.inventory;

import com.example.gstapp.dto.inventory.ItemRequestDTO;
import com.example.gstapp.dto.inventory.ItemResponseDTO;
import com.example.gstapp.model.inventory.Item;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.model.inventory.Category;
import com.example.gstapp.repository.inventory.CategoryRepository;
import com.example.gstapp.repository.inventory.ItemRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import com.example.gstapp.service.inventory.HsnMasterService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import lombok.extern.slf4j.Slf4j;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ItemService {

    private final ItemRepository itemRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final HsnMasterService hsnMasterService;

    private User getAuthenticatedUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        log.debug("Authentication context: {}", auth != null ? "Found" : "Null");
        if (auth != null) {
            log.debug("Authenticated user: {}, authorities: {}", auth.getName(), auth.getAuthorities());
        }
        
        if (auth == null) {
            log.error("Authentication is null!");
            throw new RuntimeException("Authentication is null");
        }
        
        String username = auth.getName();
        log.debug("Looking for user: {}", username);
        
        User user = userRepository.findByUsername(username)
            .orElseThrow(() -> new RuntimeException("User not found: " + username));
        
        log.debug("Found user: {} with role: {}", user.getUsername(), user.getRole());
        return user;
    }

    public List<ItemResponseDTO> getAllItems() {
        User user = getAuthenticatedUser();
        return itemRepository.findByUser(user).stream()
                .map(ItemResponseDTO::new)
                .collect(Collectors.toList());
    }

    public Optional<ItemResponseDTO> getItemById(Long id) {
        User user = getAuthenticatedUser();
        return itemRepository.findByIdAndUser(id, user)
                .map(ItemResponseDTO::new);
    }

    public ItemResponseDTO createItem(ItemRequestDTO request) {
        User user = getAuthenticatedUser();
        
        // Check for duplicate item code (barcode) for this user
        if (request.getCode() != null && !request.getCode().trim().isEmpty()) {
            itemRepository.findByCodeAndUser(request.getCode().trim(), user)
                    .ifPresent(existing -> {
                        throw new com.example.gstapp.exception.BusinessRuleException(
                                "Item with code '" + request.getCode() + "' already exists for this user");
                    });
        }
        
        // Check for duplicate item name for this user (optional - can be relaxed if needed)
        List<Item> existingItems = itemRepository.findByNameAndUser(request.getName().trim(), user);
        if (!existingItems.isEmpty()) {
             throw new com.example.gstapp.exception.BusinessRuleException(
                    "Item with name '" + request.getName() + "' already exists for this user");
        }
        
        Item item = new Item();
        mapRequestToEntity(request, item, user);
        return new ItemResponseDTO(itemRepository.save(item));
    }

    public Optional<ItemResponseDTO> updateItem(Long id, ItemRequestDTO request) {
        User user = getAuthenticatedUser();
        return itemRepository.findByIdAndUser(id, user).map(item -> {
            mapRequestToEntity(request, item, user);
            return new ItemResponseDTO(itemRepository.save(item));
        });
    }

    public boolean deleteItem(Long id) {
        User user = getAuthenticatedUser();
        return itemRepository.findByIdAndUser(id, user).map(item -> {
            itemRepository.delete(item);
            return true;
        }).orElse(false);
    }

    /**
     * Bulk import items
     */
    public List<ItemResponseDTO> importItems(List<ItemRequestDTO> requests) {
        User user = getAuthenticatedUser();
        return requests.stream()
                .map(request -> {
                    Item item = new Item();
                    mapRequestToEntity(request, item, user);
                    return new ItemResponseDTO(itemRepository.save(item));
                })
                .collect(Collectors.toList());
    }

    private Category resolveCategory(String name) {
        log.debug("Resolving category: '{}'", name);
        if (name == null || name.isBlank()) {
            log.warn("Category name is null or blank");
            return null;
        }
        
        Category category = categoryRepository.findByNameIgnoreCase(name.trim())
            .orElseGet(() -> {
                log.info("Creating new category: '{}'", name.trim());
                Category c = new Category();
                c.setName(name.trim());
                return categoryRepository.save(c);
            });
        
        log.debug("Resolved category: {}", category != null ? category.getName() : "null");
        return category;
    }

    public Optional<ItemResponseDTO> applyDiscount(Long id, String type, BigDecimal value) {
        User user = getAuthenticatedUser();
        return itemRepository.findByIdAndUser(id, user).map(item -> {
            if ("AMOUNT".equalsIgnoreCase(type)) {
                item.setDiscountAmount(value);
                item.setDiscountPercentage(BigDecimal.ZERO);
            } else if ("PERCENTAGE".equalsIgnoreCase(type)) {
                item.setDiscountPercentage(value);
                item.setDiscountAmount(BigDecimal.ZERO);
            }
            item.setDiscountType(type);
            return new ItemResponseDTO(itemRepository.save(item));
        });
    }

    public Optional<ItemResponseDTO> updateTax(Long id, BigDecimal rate, String type) {
        User user = getAuthenticatedUser();
        return itemRepository.findByIdAndUser(id, user).map(item -> {
            item.setTaxRate(rate);
            item.setTaxType(type);
            return new ItemResponseDTO(itemRepository.save(item));
        });
    }

    private void mapRequestToEntity(ItemRequestDTO request, Item item, User user) {
        log.debug("Mapping request to entity");
        log.debug("Category from request: '{}', MaximumRetailPrice: {}", request.getCategory(), request.getMaximumRetailPrice());
        
        item.setUser(user);
        item.setName(request.getName());
        item.setCode(request.getCode());
        item.setCategory(resolveCategory(request.getCategory())); // fixed
        item.setHsnSacCode(request.getHsnSacCode());
        item.setExpiryDate(request.getExpiryDate());
        item.setPrimaryUnit(request.getPrimaryUnit());
        item.setSecondaryUnit(request.getSecondaryUnit());
        item.setPurchasePrice(request.getPurchasePrice() != null ? request.getPurchasePrice() : BigDecimal.ZERO);
        item.setMaximumRetailPrice(request.getMaximumRetailPrice()); // Fixed: Add MaximumRetailPrice mapping

        // --- Sale price handling ---
        if (request.getSalePrice() != null) {
            item.setSalePrice(request.getSalePrice());
            // If DTO provides mode, use it; otherwise default to WITHOUT_TAX
            if (request.getSalePriceMode() != null &&
                    (request.getSalePriceMode().equalsIgnoreCase("WITH_TAX") ||
                     request.getSalePriceMode().equalsIgnoreCase("WITHOUT_TAX"))) {
                item.setSalePriceMode(request.getSalePriceMode());
            } else {
                item.setSalePriceMode("WITHOUT_TAX");
            }
        } else {
            item.setSalePrice(BigDecimal.ZERO);
            item.setSalePriceMode("WITHOUT_TAX");
        }

        // Tax fields - Auto-populate from HSN Master if HSN code is provided
        BigDecimal taxRate = request.getTaxRate();
        if (request.getHsnSacCode() != null && !request.getHsnSacCode().trim().isEmpty()) {
            // Try to get tax rate from HSN Master table
            BigDecimal masterTaxRate = hsnMasterService.getTaxRateByHsnCode(request.getHsnSacCode());
            if (masterTaxRate != null) {
                // Use tax rate from master table if found
                taxRate = masterTaxRate;
            }
        }
        // If tax rate is still null or zero, use the one from request (if provided)
        item.setTaxRate(taxRate != null ? taxRate : BigDecimal.ZERO);
        item.setTaxType(request.getTaxType());

        if ("AMOUNT".equalsIgnoreCase(request.getDiscountType())) {
            item.setDiscountAmount(request.getDiscountAmount() != null ? request.getDiscountAmount() : BigDecimal.ZERO);
            item.setDiscountPercentage(BigDecimal.ZERO);
        } else if ("PERCENTAGE".equalsIgnoreCase(request.getDiscountType())) {
            item.setDiscountPercentage(request.getDiscountPercentage() != null ? request.getDiscountPercentage() : BigDecimal.ZERO);
            item.setDiscountAmount(BigDecimal.ZERO);
        } else {
            item.setDiscountAmount(BigDecimal.ZERO);
            item.setDiscountPercentage(BigDecimal.ZERO);
        }

        item.setDiscountType(request.getDiscountType());
        item.setQuantity(request.getQuantity() != null ? request.getQuantity() : 1);
    }
}
