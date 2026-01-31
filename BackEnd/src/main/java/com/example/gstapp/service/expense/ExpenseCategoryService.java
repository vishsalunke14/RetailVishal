package com.example.gstapp.service.expense;

import com.example.gstapp.dto.expense.ExpenseCategoryRequestDTO;
import com.example.gstapp.dto.expense.ExpenseCategoryResponseDTO;
import com.example.gstapp.exception.BusinessRuleException;
import com.example.gstapp.exception.ResourceNotFoundException;
import com.example.gstapp.model.expense.ExpenseCategory;
import com.example.gstapp.repository.expense.ExpenseCategoryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ExpenseCategoryService {

    private final ExpenseCategoryRepository expenseCategoryRepository;

    // Convert Entity to ResponseDTO
    private ExpenseCategoryResponseDTO convertToResponseDTO(ExpenseCategory category) {
        return ExpenseCategoryResponseDTO.builder()
                .id(category.getId())
                .categoryName(category.getCategoryName())
                .expenseType(category.getExpenseType())
                .build();
    }

    // Convert RequestDTO to Entity
    private ExpenseCategory convertToEntity(ExpenseCategoryRequestDTO requestDTO) {
        ExpenseCategory category = new ExpenseCategory();
        // Trim and set values
        category.setCategoryName(requestDTO.getCategoryName() != null ? requestDTO.getCategoryName().trim() : null);
        category.setExpenseType(requestDTO.getExpenseType() != null ? requestDTO.getExpenseType().trim() : null);
        return category;
    }

    @Transactional
    public ExpenseCategoryResponseDTO createExpenseCategory(ExpenseCategoryRequestDTO requestDTO) {
        if (requestDTO == null) {
            throw new IllegalArgumentException("Expense category request DTO cannot be null");
        }

        log.debug("Creating expense category: {}", requestDTO.getCategoryName());
        
        // Validate input
        if (requestDTO.getCategoryName() == null || requestDTO.getCategoryName().trim().isEmpty()) {
            throw new BusinessRuleException("Category name cannot be empty");
        }
        if (requestDTO.getExpenseType() == null || requestDTO.getExpenseType().trim().isEmpty()) {
            throw new BusinessRuleException("Expense type cannot be empty");
        }
        
        // Check for duplicates
        if (expenseCategoryRepository.existsByCategoryNameIgnoreCase(requestDTO.getCategoryName().trim())) {
            throw new BusinessRuleException("Expense category with this name already exists");
        }
        
        // Convert and save
        ExpenseCategory entity = convertToEntity(requestDTO);
        ExpenseCategory saved = expenseCategoryRepository.save(entity);
        log.info("Expense category created successfully with ID: {}", saved.getId());
        
        return convertToResponseDTO(saved);
    }

    // --- GET ALL ---
    public List<ExpenseCategoryResponseDTO> getAllExpenseCategories() {
        List<ExpenseCategory> categories = expenseCategoryRepository.findAll();
        return categories.stream()
                .map(this::convertToResponseDTO)
                .collect(Collectors.toList());
    }

    public ExpenseCategoryResponseDTO getExpenseCategoryById(Long id) {
        if (id == null || id <= 0) {
            throw new IllegalArgumentException("Invalid expense category ID");
        }

        ExpenseCategory category = expenseCategoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Expense category not found with id: " + id));
        return convertToResponseDTO(category);
    }

    @Transactional
    public ExpenseCategoryResponseDTO updateExpenseCategory(Long id, ExpenseCategoryRequestDTO requestDTO) {
        if (id == null || id <= 0) {
            throw new IllegalArgumentException("Invalid expense category ID");
        }
        if (requestDTO == null) {
            throw new IllegalArgumentException("Expense category request DTO cannot be null");
        }

        ExpenseCategory category = expenseCategoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Expense category not found with id: " + id));
        
        // Check if name already exists (excluding current category)
        Optional<ExpenseCategory> existing = expenseCategoryRepository.findByCategoryNameIgnoreCase(requestDTO.getCategoryName());
        if (existing.isPresent() && !existing.get().getId().equals(id)) {
            throw new BusinessRuleException("Expense category with this name already exists");
        }
        
        category.setCategoryName(requestDTO.getCategoryName() != null ? requestDTO.getCategoryName().trim() : category.getCategoryName());
        category.setExpenseType(requestDTO.getExpenseType() != null ? requestDTO.getExpenseType().trim() : category.getExpenseType());
        
        ExpenseCategory updated = expenseCategoryRepository.save(category);
        log.info("Expense category updated successfully with ID: {}", id);
        return convertToResponseDTO(updated);
    }

    @Transactional
    public void deleteExpenseCategory(Long id) {
        if (id == null || id <= 0) {
            throw new IllegalArgumentException("Invalid expense category ID");
        }

        if (!expenseCategoryRepository.existsById(id)) {
            throw new ResourceNotFoundException("Expense category not found with id: " + id);
        }
        expenseCategoryRepository.deleteById(id);
        log.info("Expense category deleted successfully with ID: {}", id);
    }

    // --- SEARCH ---
    public List<ExpenseCategoryResponseDTO> searchExpenseCategories(String keyword) {
        List<ExpenseCategory> categories = expenseCategoryRepository.findByCategoryNameContainingIgnoreCase(keyword);
        return categories.stream()
                .map(this::convertToResponseDTO)
                .collect(Collectors.toList());
    }

    // --- GET BY EXPENSE TYPE ---
    public List<ExpenseCategoryResponseDTO> getExpenseCategoriesByType(String expenseType) {
        List<ExpenseCategory> categories = expenseCategoryRepository.findByExpenseType(expenseType);
        return categories.stream()
                .map(this::convertToResponseDTO)
                .collect(Collectors.toList());
    }
}

