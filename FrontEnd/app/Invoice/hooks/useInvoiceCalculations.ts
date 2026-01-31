import { useMemo } from 'react';

export interface SaleItem {
  itemId?: number | null;
  itemName: string;
  hsnCode?: string;
  gstRate?: number;
  // GST tax type for this line
  taxType?: 'WITHOUT_TAX' | 'TAX_EXCLUSIVE' | 'TAX_INCLUSIVE';

  quantity: string;
  unit: string;
  rate: string;

  // Legacy field (kept for backward compatibility, not used for new GST logic)
  tax?: string;

  // Optional precomputed fields from AddItemToSale (for UI only)
  subtotal?: number;
  discountPercent?: string;
  discountValue?: number;
  taxableAmount?: number;
  cgst?: number;
  sgst?: number;
  taxAmount?: number;
  total?: number;
}

export const useInvoiceCalculations = (
  items: SaleItem[],
  discountPercent: string,
  receivedAmount?: string
) => {
  const parseCurrency = (value: string) => {
    const num = parseFloat(value);
    return isNaN(num) ? 0 : num;
  };

  const calculations = useMemo(() => {
    // --- Per-item GST logic (aggregated) ---
    let subtotal = 0;          // Sum of line subtotals (rate × qty, before item discount)
    let invoiceLevelDiscount = parseCurrency(discountPercent) || 0;
    let taxAmount = 0;         // Sum of GST across all items
    let taxableTotal = 0;      // Sum of line taxable amounts

    items.forEach((item) => {
      const qty = parseCurrency(item.quantity || '0');
      const rate = parseCurrency(item.rate || '0');
      const lineSub = qty * rate;
      subtotal += lineSub;

      const gRate = typeof item.gstRate === 'number' ? item.gstRate : 0;
      const type = item.taxType || 'TAX_EXCLUSIVE';

      // For invoice-level summary we ignore per-line discount and treat subtotal as base.
      let lineTaxable = 0;
      let lineGst = 0;

      if (type === 'WITHOUT_TAX' || gRate === 0) {
        lineTaxable = lineSub;
        lineGst = 0;
      } else if (type === 'TAX_EXCLUSIVE') {
        lineTaxable = lineSub;
        lineGst = (lineTaxable * gRate) / 100;
      } else {
        // TAX_INCLUSIVE
        const totalInclusive = lineSub;
        lineTaxable = totalInclusive * (100 / (100 + gRate));
        lineGst = totalInclusive - lineTaxable;
      }

      taxableTotal += lineTaxable;
      taxAmount += lineGst;
    });

    // Apply optional invoice-level discount as % on taxable total
    const discountValue = (taxableTotal * invoiceLevelDiscount) / 100;
    const taxableAfterDiscount = taxableTotal - discountValue;

    const grandTotal = taxableAfterDiscount + taxAmount;
    const received = receivedAmount ? parseCurrency(receivedAmount) : 0;
    const balanceDue = grandTotal - received;

    return {
      subtotal,
      taxableTotal,
      discountValue,
      discountPercent: invoiceLevelDiscount,
      taxAmount,
      grandTotal,
      received,
      balanceDue,
    };
  }, [items, discountPercent, receivedAmount]);

  return calculations;
};

