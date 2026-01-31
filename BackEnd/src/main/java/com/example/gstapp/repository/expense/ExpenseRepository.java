package com.example.gstapp.repository.expense;


import com.example.gstapp.model.expense.Expense;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {


	    // Find all expenses for a specific merchant
	    List<Expense> findByUserId(Long userId);

	    // Find expense by unique expense number
	    Optional<Expense> findByExpenseNo(String expenseNo);

	    // Optional: find expenses by item
	    List<Expense> findByItemId(Long itemId);

	    // Optional: find expenses by category for reporting
	    List<Expense> findByCategoryAndUserId(String category, Long userId);
	    
	    // Find expenses for a merchant between two dates
	    List<Expense> findByUserIdAndExpenseDateBetween(Long userId, LocalDate startDate, LocalDate endDate);

    List<Expense> findAllByExpenseDateBetweenAndUserId(LocalDate expenseDateAfter, LocalDate expenseDateBefore, Long userId);
}