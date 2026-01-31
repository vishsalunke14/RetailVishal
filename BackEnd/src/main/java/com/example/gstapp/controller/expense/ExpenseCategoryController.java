package com.example.gstapp.controller.expense;

import com.example.gstapp.dto.expense.ExpenseCategoryRequestDTO;
import com.example.gstapp.dto.expense.ExpenseCategoryResponseDTO;
import com.example.gstapp.exception.BusinessRuleException;
import com.example.gstapp.exception.ResourceNotFoundException;
import com.example.gstapp.service.expense.ExpenseCategoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/v1/expense-categories")
@RequiredArgsConstructor
public class ExpenseCategoryController {

    private final ExpenseCategoryService expenseCategoryService;

    @PostMapping
    public ResponseEntity<ExpenseCategoryResponseDTO> createExpenseCategory(@Valid @RequestBody ExpenseCategoryRequestDTO requestDTO) {
        try {
            log.debug("Creating expense category: name={}, type={}", requestDTO.getCategoryName(), requestDTO.getExpenseType());
            ExpenseCategoryResponseDTO created = expenseCategoryService.createExpenseCategory(requestDTO);
            log.info("Expense category created successfully with ID: {}", created.getId());
            return ResponseEntity.ok(created);
        } catch (BusinessRuleException e) {
            log.warn("Business rule violation while creating expense category: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            log.error("Error creating expense category", e);
            return ResponseEntity.status(500).build();
        }
    }

    @GetMapping
    public ResponseEntity<List<ExpenseCategoryResponseDTO>> getAllExpenseCategories() {
        log.debug("Fetching all expense categories");
        List<ExpenseCategoryResponseDTO> categories = expenseCategoryService.getAllExpenseCategories();
        return ResponseEntity.ok(categories);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ExpenseCategoryResponseDTO> getExpenseCategoryById(@PathVariable Long id) {
        try {
            ExpenseCategoryResponseDTO category = expenseCategoryService.getExpenseCategoryById(id);
            return ResponseEntity.ok(category);
        } catch (ResourceNotFoundException e) {
            log.warn("Expense category not found with ID: {}", id);
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            log.error("Error fetching expense category with ID: {}", id, e);
            return ResponseEntity.status(500).build();
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<ExpenseCategoryResponseDTO> updateExpenseCategory(
            @PathVariable Long id,
            @Valid @RequestBody ExpenseCategoryRequestDTO requestDTO) {
        try {
            log.debug("Updating expense category with ID: {}", id);
            ExpenseCategoryResponseDTO updated = expenseCategoryService.updateExpenseCategory(id, requestDTO);
            log.info("Expense category updated successfully with ID: {}", id);
            return ResponseEntity.ok(updated);
        } catch (ResourceNotFoundException e) {
            log.warn("Expense category not found with ID: {}", id);
            return ResponseEntity.notFound().build();
        } catch (BusinessRuleException e) {
            log.warn("Business rule violation while updating expense category: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            log.error("Error updating expense category with ID: {}", id, e);
            return ResponseEntity.status(500).build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteExpenseCategory(@PathVariable Long id) {
        try {
            log.info("Deleting expense category with ID: {}", id);
            expenseCategoryService.deleteExpenseCategory(id);
            return ResponseEntity.ok().build();
        } catch (ResourceNotFoundException e) {
            log.warn("Expense category not found with ID: {}", id);
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            log.error("Error deleting expense category with ID: {}", id, e);
            return ResponseEntity.status(500).build();
        }
    }

    @GetMapping("/search")
    public ResponseEntity<List<ExpenseCategoryResponseDTO>> searchExpenseCategories(@RequestParam String keyword) {
        if (keyword == null || keyword.trim().isEmpty()) {
            return ResponseEntity.badRequest().build();
        }

        log.debug("Searching expense categories with keyword: {}", keyword);
        List<ExpenseCategoryResponseDTO> categories = expenseCategoryService.searchExpenseCategories(keyword);
        return ResponseEntity.ok(categories);
    }

    @GetMapping("/type/{expenseType}")
    public ResponseEntity<List<ExpenseCategoryResponseDTO>> getExpenseCategoriesByType(@PathVariable String expenseType) {
        if (expenseType == null || expenseType.trim().isEmpty()) {
            return ResponseEntity.badRequest().build();
        }

        log.debug("Fetching expense categories by type: {}", expenseType);
        List<ExpenseCategoryResponseDTO> categories = expenseCategoryService.getExpenseCategoriesByType(expenseType);
        return ResponseEntity.ok(categories);
    }
}

