package com.example.gstapp.validator;

import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.inventory.CategoryRepository;
import com.example.gstapp.repository.inventory.ItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import static com.example.gstapp.util.constants.ExceptionMessageConstants.*;

@Component
@RequiredArgsConstructor
public class CategoryValidator {

    private final CategoryRepository categoryRepository;
    private final ItemRepository itemRepository;

    /**
     * Checks if the category name is unique for the user in the database.
     * Use this during creation.
     */
    public void validateUniqueName(String name, User user) {
        if (categoryRepository.existsByUserAndNameIgnoreCase(user, name)) {
            throw new RuntimeException(CATEGORY_ALREADY_EXISTS + name);
        }
    }

    /**
     * Checks if a category exists before performing operations on it.
     * Use this for delete or update operations.
     */
    public void validateExists(Long id) {
        if (id == null || !categoryRepository.existsById(id)) {
            throw new RuntimeException(CATEGORY_NOT_FOUND + id);
        }
    }

    /**
     * VALIDATION FOR DELETE:
     * Ensures no active products are using this category.
     */
    public void validateCanDelete(Long id) {
        validateExists(id); // First ensure category exists

        // Check if products reference this category
        boolean hasProducts = itemRepository.existsByCategoryId(id);
        if (hasProducts) {
            throw new RuntimeException(CATEGORY_HAS_PRODUCTS);
        }
    }
}