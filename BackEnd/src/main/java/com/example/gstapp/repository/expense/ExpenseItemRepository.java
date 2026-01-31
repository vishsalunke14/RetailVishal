package com.example.gstapp.repository.expense;

import com.example.gstapp.model.expense.ExpenseItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ExpenseItemRepository extends JpaRepository<ExpenseItem, Long> {
    
    List<ExpenseItem> findByItemNameContainingIgnoreCase(String itemName);
    
    Optional<ExpenseItem> findByItemNameIgnoreCase(String itemName);
    
    boolean existsByItemNameIgnoreCase(String itemName);
}

