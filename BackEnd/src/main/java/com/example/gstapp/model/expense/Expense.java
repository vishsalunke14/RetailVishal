package com.example.gstapp.model.expense;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "expenses")
@Getter
@Setter
public class Expense {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "expense_no", nullable = false, unique = true)
    private String expenseNo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "item_id", nullable = false)
    private ExpenseItem item;   // Link to ExpenseItem

    @Column(name = "expense_date", nullable = false)
    private LocalDate expenseDate;

    private String category;

    private String description;

    @Column(name = "check_no")
    private String checkNo;

    private BigDecimal cash = BigDecimal.ZERO;

    private BigDecimal cheque = BigDecimal.ZERO;

    private BigDecimal quantity;

    private BigDecimal rate;

    @Column(name = "amount", precision = 10, scale = 2)
    private BigDecimal amount;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    // Auto-calc amount before saving/updating
    @PrePersist
    @PreUpdate
    public void calculateAmount() {
        if (quantity != null && rate != null) {
            this.amount = quantity.multiply(rate);
        }
        this.updatedAt = LocalDateTime.now();
    }

}
