package com.example.gstapp.repository.expense;

import com.example.gstapp.model.expense.ExpenseCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ExpenseCategoryRepository extends JpaRepository<ExpenseCategory, Long> {
    
    List<ExpenseCategory> findByCategoryNameContainingIgnoreCase(String categoryName);
    
    Optional<ExpenseCategory> findByCategoryNameIgnoreCase(String categoryName);
    
    boolean existsByCategoryNameIgnoreCase(String categoryName);
    
    List<ExpenseCategory> findByExpenseType(String expenseType);
}

