package com.example.gstapp.model.purchase;

import com.example.gstapp.model.customer.Supplier;
import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "purchase_orders")
@Getter
@Setter
public class PurchaseOrder {

	    @Id
	    @GeneratedValue(strategy = GenerationType.IDENTITY)
	    private Long id;

	    @ManyToOne(fetch = FetchType.LAZY)
	    @JoinColumn(name = "supplier_id", nullable = false)
	    private Supplier supplier;

	    @Column(name = "party_name", length = 100)
	    private String partyName; // Denormalized for quick access, derived from supplier.name

	    @Column(name = "due_date")
	    private LocalDate dueDate;

	    @Column(name = "total_amount", nullable = false)
	    private BigDecimal totalAmount = BigDecimal.ZERO;

	    @Column(name = "advance_amount", nullable = false)
	    private BigDecimal advanceAmount = BigDecimal.ZERO;

	    @Column(name = "balance_due", nullable = false)
	    private BigDecimal balanceDue = BigDecimal.ZERO;

	    @Column(name = "payment_type", length = 20)
	    private String paymentType; // CASH, CHEQUE, BANK

	    @Column(name = "ref_no", length = 50)
	    private String refNo;

	    @Column(name = "description", length = 500)
	    private String description;

	    @Column(name = "state_of_supply", length = 50)
	    private String stateOfSupply;

	    @Column(name = "user_id", nullable = false)
	    private Long userId;

	    @OneToMany(mappedBy = "purchaseOrder", cascade = CascadeType.ALL, orphanRemoval = true)
	    private List<PurchaseOrderItem> items = new ArrayList<>();

	    @Column(name = "created_at")
	    private java.util.Date createdAt = new java.util.Date();

	    @Column(name = "updated_at")
	    private java.util.Date updatedAt = new java.util.Date();

}
