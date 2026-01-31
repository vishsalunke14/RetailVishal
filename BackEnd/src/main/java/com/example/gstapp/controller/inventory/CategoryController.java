package com.example.gstapp.controller.inventory;

import com.example.gstapp.service.inventory.CategoryService;
import com.example.gstapp.dto.inventory.category.CategoryRequestDto;
import com.example.gstapp.dto.inventory.category.CategoryResponseDTO;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST Controller for managing Categories.
 * Exposes endpoints for CRUD operations and Search.
 */
@Slf4j
@RestController
@RequestMapping("/api/v1/categories")
@RequiredArgsConstructor
public class CategoryController {

    private final CategoryService categoryService;

    /**
     * Create a new category.
     * Use @Valid to trigger DTO validation (e.g., @NotBlank).
     */
    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<CategoryResponseDTO> createCategory(@RequestBody @Valid CategoryRequestDto dto) {
        return ResponseEntity.ok(categoryService.createCategory(dto));
    }

    /**
     * Get all categories.
     */
    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<CategoryResponseDTO>> getAllCategories() {
        log.debug("REST request to get all Categories");
        return ResponseEntity.ok(categoryService.findAll());
    }

    /**
     * Search categories by keyword.
     */
    @GetMapping("/search")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<CategoryResponseDTO>> searchCategories(@RequestParam("q") String keyword) {
        if (keyword == null || keyword.trim().isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        log.debug("Searching categories with keyword: {}", keyword);
        return ResponseEntity.ok(categoryService.searchCategories(keyword));
    }


    /**
     * Delete a category.
     */    @DeleteMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<String> deleteCategory(@PathVariable Long id) {
        if (id == null || id <= 0) {
            return ResponseEntity.badRequest().body("Invalid category ID");
        }
        log.info("Deleting category with ID: {}", id);
        categoryService.deleteCategory(id);
        return ResponseEntity.ok("Category deleted successfully");
    }
}
