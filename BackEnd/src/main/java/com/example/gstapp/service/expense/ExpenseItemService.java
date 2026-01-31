package com.example.gstapp.service.expense;

import com.example.gstapp.dto.expense.ExpenseItemRequestDTO;
import com.example.gstapp.dto.expense.ExpenseItemResponseDTO;
import com.example.gstapp.model.expense.ExpenseItem;
import com.example.gstapp.repository.expense.ExpenseItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ExpenseItemService {

    private final ExpenseItemRepository expenseItemRepository;

    // Convert Entity to ResponseDTO
    private ExpenseItemResponseDTO convertToResponseDTO(ExpenseItem item) {
        return ExpenseItemResponseDTO.builder()
                .id(item.getId())
                .itemName(item.getItemName())
                .build();
    }

    // Convert RequestDTO to Entity
    private ExpenseItem convertToEntity(ExpenseItemRequestDTO requestDTO) {
        ExpenseItem item = new ExpenseItem();
        item.setItemName(requestDTO.getItemName());
        return item;
    }

    // --- CREATE ---
    @Transactional
    public ExpenseItemResponseDTO createExpenseItem(ExpenseItemRequestDTO requestDTO) {
        if (expenseItemRepository.existsByItemNameIgnoreCase(requestDTO.getItemName())) {
            throw new RuntimeException("Expense item with this name already exists!");
        }
        ExpenseItem saved = expenseItemRepository.save(convertToEntity(requestDTO));
        return convertToResponseDTO(saved);
    }

    // --- GET ALL ---
    public List<ExpenseItemResponseDTO> getAllExpenseItems() {
        List<ExpenseItem> items = expenseItemRepository.findAll();
        return items.stream()
                .map(this::convertToResponseDTO)
                .collect(Collectors.toList());
    }

    // --- GET BY ID ---
    public ExpenseItemResponseDTO getExpenseItemById(Long id) {
        ExpenseItem item = expenseItemRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Expense item not found with id: " + id));
        return convertToResponseDTO(item);
    }

    // --- UPDATE ---
    @Transactional
    public ExpenseItemResponseDTO updateExpenseItem(Long id, ExpenseItemRequestDTO requestDTO) {
        ExpenseItem item = expenseItemRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Expense item not found with id: " + id));
        
        // Check if name already exists (excluding current item)
        Optional<ExpenseItem> existing = expenseItemRepository.findByItemNameIgnoreCase(requestDTO.getItemName());
        if (existing.isPresent() && !existing.get().getId().equals(id)) {
            throw new RuntimeException("Expense item with this name already exists!");
        }
        
        item.setItemName(requestDTO.getItemName());
        ExpenseItem updated = expenseItemRepository.save(item);
        return convertToResponseDTO(updated);
    }

    // --- DELETE ---
    @Transactional
    public void deleteExpenseItem(Long id) {
        if (!expenseItemRepository.existsById(id)) {
            throw new RuntimeException("Expense item not found with id: " + id);
        }
        expenseItemRepository.deleteById(id);
    }

    // --- SEARCH ---
    public List<ExpenseItemResponseDTO> searchExpenseItems(String keyword) {
        List<ExpenseItem> items = expenseItemRepository.findByItemNameContainingIgnoreCase(keyword);
        return items.stream()
                .map(this::convertToResponseDTO)
                .collect(Collectors.toList());
    }
}

