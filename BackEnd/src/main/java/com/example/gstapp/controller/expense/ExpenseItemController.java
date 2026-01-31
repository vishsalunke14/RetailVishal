package com.example.gstapp.controller.expense;

import com.example.gstapp.dto.expense.ExpenseItemRequestDTO;
import com.example.gstapp.dto.expense.ExpenseItemResponseDTO;
import com.example.gstapp.service.expense.ExpenseItemService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/expense-items")
public class ExpenseItemController {

    private final ExpenseItemService expenseItemService;

    // --- CREATE EXPENSE ITEM ---
    @PostMapping
    public ResponseEntity<ExpenseItemResponseDTO> createExpenseItem(@Valid @RequestBody ExpenseItemRequestDTO requestDTO) {
        try {
            ExpenseItemResponseDTO created = expenseItemService.createExpenseItem(requestDTO);
            return ResponseEntity.ok(created);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            return ResponseEntity.status(500).build();
        }
    }

    // --- GET ALL EXPENSE ITEMS ---
    @GetMapping
    public ResponseEntity<List<ExpenseItemResponseDTO>> getAllExpenseItems() {
        List<ExpenseItemResponseDTO> items = expenseItemService.getAllExpenseItems();
        return ResponseEntity.ok(items);
    }

    // --- GET EXPENSE ITEM BY ID ---
    @GetMapping("/{id}")
    public ResponseEntity<ExpenseItemResponseDTO> getExpenseItemById(@PathVariable Long id) {
        try {
            ExpenseItemResponseDTO item = expenseItemService.getExpenseItemById(id);
            return ResponseEntity.ok(item);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // --- UPDATE EXPENSE ITEM ---
    @PutMapping("/{id}")
    public ResponseEntity<ExpenseItemResponseDTO> updateExpenseItem(
            @PathVariable Long id,
            @Valid @RequestBody ExpenseItemRequestDTO requestDTO) {
        try {
            ExpenseItemResponseDTO updated = expenseItemService.updateExpenseItem(id, requestDTO);
            return ResponseEntity.ok(updated);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            return ResponseEntity.status(500).build();
        }
    }

    // --- DELETE EXPENSE ITEM ---
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteExpenseItem(@PathVariable Long id) {
        try {
            expenseItemService.deleteExpenseItem(id);
            return ResponseEntity.ok().build();
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            return ResponseEntity.status(500).build();
        }
    }

    // --- SEARCH EXPENSE ITEMS ---
    @GetMapping("/search")
    public ResponseEntity<List<ExpenseItemResponseDTO>> searchExpenseItems(@RequestParam String keyword) {
        List<ExpenseItemResponseDTO> items = expenseItemService.searchExpenseItems(keyword);
        return ResponseEntity.ok(items);
    }
}

