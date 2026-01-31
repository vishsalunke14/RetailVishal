package com.example.gstapp.model.purchase;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import java.math.BigDecimal;
import com.example.gstapp.model.inventory.Item;

@Entity
@Table(name = "purchase_order_items")
@Getter
@Setter
public class PurchaseOrderItem {

	    @Id
	    @GeneratedValue(strategy = GenerationType.IDENTITY)
	    private Long id;

	    @ManyToOne
	    @JoinColumn(name = "purchase_order_id", nullable = false)
	    private PurchaseOrder purchaseOrder;

	    @ManyToOne
	    @JoinColumn(name = "item_id", nullable = false)
	    private Item item;

	    @Column(nullable = false)
	    private BigDecimal quantity;

	    @Column(length = 20)
	    private String unit;

	    @Column(nullable = false)
	    private BigDecimal rate;

	    @Column(name = "tax_included")
	    private Boolean taxIncluded = true;

	    @Column(nullable = false)
	    private BigDecimal amount;

}
