package com.example.gstapp.service.inventory;

import com.example.gstapp.dto.inventory.category.*;
import com.example.gstapp.model.inventory.Category;
import com.example.gstapp.model.inventory.Item;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.inventory.CategoryRepository;
import com.example.gstapp.repository.inventory.ItemRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import com.example.gstapp.validator.CategoryValidator;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.modelmapper.ModelMapper;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Service class responsible for managing Category operations.
 * <p>
 * This class handles business logic for creating, updating, searching,
 * and deleting categories. It delegates validation rules to {@link CategoryValidator}
 * and interacts with the database via {@link CategoryRepository}.
 * </p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryValidator validator;
    private final CategoryRepository categoryRepository;
    private final ItemRepository itemRepository;
    private final UserRepository userRepository;
    private final ModelMapper mapper;

    private static final String CACHE_NAME = "categories";

    private User getAuthenticatedUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) {
            throw new RuntimeException("Authentication is null");
        }
        String username = auth.getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found: " + username));
    }

    /**
     * Creates a new Category.
     * <p>
     * Validates that the category name is unique before saving.
     * </p>
     *
     * @param dto the data transfer object containing category details.
     * @return the created {@link CategoryResponseDTO} with generated ID.
     * @throws RuntimeException if a category with the same name already exists.
     */
    @Transactional
    @CacheEvict(value = CACHE_NAME, key = "'findAll_' + T(org.springframework.security.core.context.SecurityContextHolder).getContext().getAuthentication().getName()")
    public CategoryResponseDTO createCategory(CategoryRequestDto dto) {
        log.info("Request to create new category with name: {}", dto.getName());

        User user = getAuthenticatedUser();
        validator.validateUniqueName(dto.getName(), user);

        Category category = mapper.map(dto, Category.class);
        category.setUser(user);

        Category saved = categoryRepository.save(category);

        log.info("Successfully created category. ID: {}", saved.getId());

        return mapper.map(saved, CategoryResponseDTO.class);
    }

    /**
     * Retrieves all Categories for the authenticated user.
     *
     * @return a list of all {@link CategoryResponseDTO}s for the user.
     */
    @Cacheable(value = CACHE_NAME, key = "'findAll_' + T(org.springframework.security.core.context.SecurityContextHolder).getContext().getAuthentication().getName()")
    public List<CategoryResponseDTO> findAll() {
        log.debug("Fetching all categories for user");
        User user = getAuthenticatedUser();
        List<Category> categories = categoryRepository.findByUser(user);

        return categories.stream()
                .map(this::mapItemsToCategoryResponse)
                .toList();
    }

    /**
     * Searches for Categories matching a keyword for the authenticated user.
     * <p>
     * Performs a case-insensitive search on the category name.
     * </p>
     *
     * @param keyword the string to search for within category names.
     * @return a list of matching {@link CategoryResponseDTO}s.
     */
    @Cacheable(value = CACHE_NAME, key = "'search_' + #keyword + '_' + T(org.springframework.security.core.context.SecurityContextHolder).getContext().getAuthentication().getName()")
    public List<CategoryResponseDTO> searchCategories(String keyword) {
        log.info("Searching categories with keyword: {}", keyword);

        User user = getAuthenticatedUser();
        List<Category> results = categoryRepository.findByUserAndNameContainingIgnoreCase(user, keyword);

        log.info("Found {} categories matching keyword: {}", results.size(), keyword);
        return results.stream()
                .map(this::mapItemsToCategoryResponse)
                .toList();
    }

    /**
     * Deletes a Category by its ID.
     * <p>
     * Validates that the category exists and ensures no products are currently
     * linked to it before deletion to prevent data integrity issues.
     * </p>
     *
     * @param id the unique identifier of the category to delete.
     * @throws RuntimeException if the category is not found or is in use by products.
     */
    @Transactional
    @CacheEvict(value = CACHE_NAME, key = "'findAll_' + T(org.springframework.security.core.context.SecurityContextHolder).getContext().getAuthentication().getName()")
    public void deleteCategory(Long id) {
        log.warn("Request to delete category ID: {}", id);

        User user = getAuthenticatedUser();
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Category not found: " + id));

        if (!category.getUser().equals(user)) {
            throw new RuntimeException("Unauthorized to delete this category");
        }

        validator.validateCanDelete(id);

        categoryRepository.deleteById(id);

        log.info("Successfully deleted category ID: {}", id);
    }

    /**
     * Helper Function that maps ID of Items that fall under the specified category
     *
     * @param category the Category Entity of the is linked to items
     * @return Mapped CategoryResponseDTO with linked itemIds
     */
    private CategoryResponseDTO mapItemsToCategoryResponse(Category category) {
        CategoryResponseDTO response = mapper.map(category, CategoryResponseDTO.class);
        response.setItemIds(
                itemRepository.findAllByCategory(category).stream()
                        .map(Item::getId).toList()
        );
        return response;
    }

}
