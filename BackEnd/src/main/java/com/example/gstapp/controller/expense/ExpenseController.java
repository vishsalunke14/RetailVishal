package com.example.gstapp.controller.expense;

import com.example.gstapp.dto.expense.ExpenseRequestDTO;
import com.example.gstapp.dto.expense.ExpenseResponseDTO;
import com.example.gstapp.service.expense.ExpenseService;
import com.example.gstapp.service.authentication.SecurityService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/expenses")
public class ExpenseController {

	    private final ExpenseService expenseService;
	    private final SecurityService securityService;

	    // ---------------- CREATE EXPENSE ----------------
	    @PostMapping
	    public ResponseEntity<ExpenseResponseDTO> createExpense(@Valid @RequestBody ExpenseRequestDTO requestDTO) {
	        Long userId = securityService.getCurrentUserId();
	        log.info("POST /api/v1/expenses - Creating expense for user: {}", userId);
	        
	        try {
	            // Set userId from JWT token (override any value in request for security)
	            requestDTO.setUserId(userId);
	            
	            ExpenseResponseDTO savedExpense = expenseService.createExpense(requestDTO);
	            log.info("Expense created successfully: ID={}", savedExpense.getExpenseNo());
	            return ResponseEntity.ok(savedExpense);
	        } catch (Exception e) {
	            log.error("Error creating expense: {}", e.getMessage(), e);
	            return ResponseEntity.badRequest().build();
	        }
	    }

	    // ---------------- GET ALL EXPENSES FOR USER ----------------
	    @GetMapping
	    public ResponseEntity<List<ExpenseResponseDTO>> getExpenses(
	            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
	            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
	        Long userId = securityService.getCurrentUserId();
	        log.info("GET /api/v1/expenses - Fetching expenses for user: {}", userId);

	        try {
	            List<ExpenseResponseDTO> expenses;

	            if (startDate != null && endDate != null) {
	                expenses = expenseService.getExpensesByUserAndDateRange(userId, startDate, endDate);
	            } else {
	                expenses = expenseService.getExpensesByUser(userId);
	            }

	            return ResponseEntity.ok(expenses);
	        } catch (Exception e) {
	            log.error("Error fetching expenses: {}", e.getMessage(), e);
	            return ResponseEntity.badRequest().build();
	        }
	    }

	    // ---------------- GET EXPENSE BY ID ----------------
	    @GetMapping("/{id}")
	    public ResponseEntity<ExpenseResponseDTO> getExpenseById(@PathVariable Long id) {
	        Long userId = securityService.getCurrentUserId();
	        log.info("GET /api/v1/expenses/{} - Fetching expense for user: {}", id, userId);
	        
	        try {
	            ExpenseResponseDTO expense = expenseService.getExpenseById(id, userId);
	            return ResponseEntity.ok(expense);
	        } catch (Exception e) {
	            log.error("Error fetching expense: {}", e.getMessage(), e);
	            return ResponseEntity.notFound().build();
	        }
	    }

	    // ---------------- UPDATE EXPENSE ----------------
	    @PutMapping("/{id}")
	    public ResponseEntity<ExpenseResponseDTO> updateExpense(
	            @PathVariable Long id,
	            @Valid @RequestBody ExpenseRequestDTO requestDTO) {
	        Long userId = securityService.getCurrentUserId();
	        log.info("PUT /api/v1/expenses/{} - Updating expense for user: {}", id, userId);
	        
	        try {
	            requestDTO.setUserId(userId);
	            ExpenseResponseDTO updated = expenseService.updateExpense(id, userId, requestDTO);
	            return ResponseEntity.ok(updated);
	        } catch (Exception e) {
	            log.error("Error updating expense: {}", e.getMessage(), e);
	            return ResponseEntity.badRequest().build();
	        }
	    }

	    // ---------------- DELETE EXPENSE ----------------
	    @DeleteMapping("/{id}")
	    public ResponseEntity<?> deleteExpense(@PathVariable Long id) {
	        Long userId = securityService.getCurrentUserId();
	        log.info("DELETE /api/v1/expenses/{} - Deleting expense for user: {}", id, userId);
	        
	        try {
	            expenseService.deleteExpense(id, userId);
	            return ResponseEntity.ok().build();
	        } catch (Exception e) {
	            log.error("Error deleting expense: {}", e.getMessage(), e);
	            return ResponseEntity.badRequest().build();
	        }
	    }

}
