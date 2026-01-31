package com.example.gstapp.service.expense;

import com.example.gstapp.dto.expense.ExpenseRequestDTO;
import com.example.gstapp.dto.expense.ExpenseResponseDTO;
import com.example.gstapp.model.expense.Expense;
import com.example.gstapp.model.expense.ExpenseItem;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.expense.ExpenseItemRepository;
import com.example.gstapp.repository.expense.ExpenseRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final ExpenseItemRepository expenseItemRepository;
    private final UserRepository userRepository;

    // Create a new expense
    @Transactional
    public ExpenseResponseDTO createExpense(ExpenseRequestDTO requestDTO) throws Exception {

        // 1. Check expense item exists
        Optional<ExpenseItem> itemOpt = expenseItemRepository.findById(requestDTO.getItemId());
        if (itemOpt.isEmpty()) {
            throw new Exception("Expense item not found with ID: " + requestDTO.getItemId());
        }
        ExpenseItem expenseItem = itemOpt.get();

        // 2. Check user exists
        Optional<User> userOpt = userRepository.findById(requestDTO.getUserId());
        if (userOpt.isEmpty()) {
            throw new Exception("User not found with ID: " + requestDTO.getUserId());
        }

        // 3. Map DTO → Entity
        Expense expense = new Expense();
        expense.setExpenseNo(requestDTO.getExpenseNo());
        expense.setItem(expenseItem);
        expense.setExpenseDate(requestDTO.getExpenseDate());
        expense.setCategory(requestDTO.getCategory());
        expense.setDescription(requestDTO.getDescription());
        expense.setCheckNo(requestDTO.getCheckNo());
        expense.setCash(requestDTO.getCash() != null ? requestDTO.getCash() : null);
        expense.setCheque(requestDTO.getCheque() != null ? requestDTO.getCheque() : null);
        expense.setQuantity(requestDTO.getQuantity());
        expense.setRate(requestDTO.getRate());
        expense.setUserId(requestDTO.getUserId());

        // amount will auto-calc in @PrePersist/@PreUpdate
        Expense saved = expenseRepository.save(expense);

        return mapToExpenseResponseDTO(saved);
    }

    // Fetch all expenses for a user
    public List<ExpenseResponseDTO> getExpensesByUser(Long userId) {
        return expenseRepository.findByUserId(userId).stream()
                .map(this::mapToExpenseResponseDTO)
                .collect(Collectors.toList());
    }

    // ---------------- GET EXPENSES BY USER AND DATE RANGE ----------------
    public List<ExpenseResponseDTO> getExpensesByUserAndDateRange(Long userId, LocalDate startDate, LocalDate endDate) {
        return expenseRepository.findByUserIdAndExpenseDateBetween(userId, startDate, endDate).stream()
                .map(this::mapToExpenseResponseDTO)
                .collect(Collectors.toList());
    }

    public ExpenseResponseDTO getExpenseById(Long id, Long userId) {
        Expense expense = expenseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Expense not found"));
        if (!expense.getUserId().equals(userId)) {
            throw new RuntimeException("Expense not found");
        }
        return mapToExpenseResponseDTO(expense);
    }

    @Transactional
    public ExpenseResponseDTO updateExpense(Long id, Long userId, ExpenseRequestDTO requestDTO) throws Exception {
        Expense expense = expenseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Expense not found"));
        if (!expense.getUserId().equals(userId)) {
            throw new RuntimeException("Expense not found");
        }

        Optional<ExpenseItem> itemOpt = expenseItemRepository.findById(requestDTO.getItemId());
        if (itemOpt.isEmpty()) {
            throw new Exception("Expense item not found with ID: " + requestDTO.getItemId());
        }

        expense.setExpenseNo(requestDTO.getExpenseNo());
        expense.setItem(itemOpt.get());
        expense.setExpenseDate(requestDTO.getExpenseDate());
        expense.setCategory(requestDTO.getCategory());
        expense.setDescription(requestDTO.getDescription());
        expense.setCheckNo(requestDTO.getCheckNo());
        expense.setCash(requestDTO.getCash());
        expense.setCheque(requestDTO.getCheque());
        expense.setQuantity(requestDTO.getQuantity());
        expense.setRate(requestDTO.getRate());

        Expense updated = expenseRepository.save(expense);
        return mapToExpenseResponseDTO(updated);
    }

    @Transactional
    public void deleteExpense(Long id, Long userId) {
        Expense expense = expenseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Expense not found"));
        if (!expense.getUserId().equals(userId)) {
            throw new RuntimeException("Expense not found");
        }
        expenseRepository.delete(expense);
    }

    private ExpenseResponseDTO mapToExpenseResponseDTO(Expense expense) {
        return ExpenseResponseDTO.builder()
                .id(expense.getId())
                .expenseNo(expense.getExpenseNo())
                .itemId(expense.getItem().getId())
                .expenseDate(expense.getExpenseDate())
                .category(expense.getCategory())
                .description(expense.getDescription())
                .checkNo(expense.getCheckNo())
                .cash(expense.getCash())
                .cheque(expense.getCheque())
                .quantity(expense.getQuantity())
                .rate(expense.getRate())
                .amount(expense.getAmount())
                .userId(expense.getUserId())
                .build();
    }

}
