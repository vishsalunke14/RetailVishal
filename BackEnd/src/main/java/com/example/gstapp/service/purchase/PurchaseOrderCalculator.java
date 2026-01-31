package com.example.gstapp.service.purchase;

import com.example.gstapp.model.purchase.PurchaseOrder;
import com.example.gstapp.model.purchase.PurchaseOrderItem;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

/**
 * Component responsible for calculating the total amounts for a Purchase Order.
 */
@Slf4j
@Component
public class PurchaseOrderCalculator {

    /**
     * Calculates the total amount, line item amounts, and balance due for a given purchase order.
     *
     * @param purchaseOrder The PurchaseOrder entity to calculate.
     */
    public void calculateOrderTotal(PurchaseOrder purchaseOrder) {
        log.debug("Calculating order totals for Purchase Order ID: {}", purchaseOrder.getId());
        BigDecimal totalAmount = BigDecimal.ZERO;
        List<PurchaseOrderItem> purchaseOrderItems = purchaseOrder.getItems();

        if (purchaseOrderItems != null) {
            for (PurchaseOrderItem purchaseOrderItem : purchaseOrderItems) {
                // Calculate line amount = Rate * Quantity
                BigDecimal lineAmount = purchaseOrderItem.getRate().multiply(purchaseOrderItem.getQuantity());
                purchaseOrderItem.setAmount(lineAmount);
                totalAmount = totalAmount.add(lineAmount);
                log.trace("Calculated line amount for item {}: {}", purchaseOrderItem.getItem().getId(), lineAmount);
            }
        }

        // Set total
        purchaseOrder.setTotalAmount(totalAmount);
        log.debug("Total amount calculated: {}", totalAmount);

        // Handle Advance and balance
        BigDecimal advance = purchaseOrder.getAdvanceAmount() != null ? purchaseOrder.getAdvanceAmount() : BigDecimal.ZERO;
        purchaseOrder.setAdvanceAmount(advance);

        // Balance = Total - Advance
        BigDecimal balanceDue = totalAmount.subtract(advance);
        purchaseOrder.setBalanceDue(balanceDue);
        log.debug("Balance due calculated: {}", balanceDue);
    }

}
