package com.example.gstapp.model.inventory;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.Date;

@Entity
@Table(name = "inventory")
@Getter
@Setter
public class Inventory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Many inventory records can be linked to one item
    @ManyToOne
    @JoinColumn(name = "item_id", nullable = false)
    private Item item;

    private Integer openingStock;
    private Integer currentStock;

    private LocalDate asOfDate;

    private Integer minStockQuantity;
    private Integer reorderLevel;

    private String itemLocation;

    private Boolean isActive = true;

    // User who owns the inventory record
    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private com.example.gstapp.model.authentication.User user;

    @Temporal(TemporalType.TIMESTAMP)
    private Date createdDate = new Date();

    @Temporal(TemporalType.TIMESTAMP)
    private Date lastUpdated = new Date();

    // ---------------- Stock methods ----------------

    public void updateStock(Integer quantity, boolean isSale) {
        if (isSale) {
            this.currentStock = Math.max(0, currentStock - quantity);
        } else {
            this.currentStock = currentStock + quantity;
        }
        this.lastUpdated = new Date();
    }

    public void adjustStock(Integer newQuantity) {
        this.currentStock = newQuantity;
        this.lastUpdated = new Date();
    }

    public boolean isLowStock() {
        return minStockQuantity != null && currentStock <= minStockQuantity;
    }

    public boolean needsReorder() {
        return reorderLevel != null && currentStock <= reorderLevel;
    }


    public void setOpeningStock(Integer openingStock) {
        this.openingStock = openingStock;
        if (this.currentStock == null) {
            this.currentStock = openingStock;
        }
    }

}
