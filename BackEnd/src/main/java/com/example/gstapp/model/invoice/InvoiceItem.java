package com.example.gstapp.model.invoice;
import java.math.BigDecimal;

import jakarta.persistence.*;
import lombok.*;
import com.example.gstapp.model.inventory.Item;

@Entity
@Table(name = "invoice_items")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InvoiceItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "invoice_id", nullable = false)
    private Invoice invoice;

    @ManyToOne
    @JoinColumn(name = "item_id", nullable = false) // enforce non-null
    private Item item;

    @Column(nullable = false)
    private String itemName;

    private BigDecimal quantity;

    // Unit price (rate) at the time of billing
    private BigDecimal price;

    // Snapshot of HSN and GST meta at invoice time (for audit safety)
    @Column(name = "hsn_code", length = 10)
    private String hsnCode;

    @Column(name = "gst_rate", precision = 5, scale = 2)
    private BigDecimal gstRate;

    /**
     * Tax calculation mode for this line item:
     *  - WITHOUT_TAX
     *  - TAX_EXCLUSIVE
     *  - TAX_INCLUSIVE
     */
    @Column(name = "tax_type", length = 30)
    private String taxType;

    // Core amounts per line item
    @Column(name = "taxable_amount", precision = 15, scale = 2)
    private BigDecimal taxableAmount;

    @Column(name = "cgst_amount", precision = 15, scale = 2)
    private BigDecimal cgstAmount;

    @Column(name = "sgst_amount", precision = 15, scale = 2)
    private BigDecimal sgstAmount;

    @Column(name = "igst_amount", precision = 15, scale = 2)
    private BigDecimal igstAmount;

    @Column(name = "total_amount", precision = 15, scale = 2)
    private BigDecimal totalAmount;

    /**
     * Legacy single tax field kept for backward compatibility.
     * Stores the total GST amount for the line (CGST + SGST + IGST).
     */
    private BigDecimal tax;

}
