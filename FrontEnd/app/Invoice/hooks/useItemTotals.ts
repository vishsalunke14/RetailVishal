import { useEffect, useState } from 'react';
import { parseCurrency } from '../utils/invoiceUtils';

interface ItemTotalsParams {
  quantity: string;
  rate: string;
  discountPercent: string;
  // GST tax type for the line item
  taxType: 'WITHOUT_TAX' | 'TAX_EXCLUSIVE' | 'TAX_INCLUSIVE';
  // GST rate (%) coming from HSN mapping (can be undefined)
  gstRate?: number;
}

/**
 * useItemTotals
 *  - Implements Vyapar-style GST calculation for a single invoice line item.
 *  - All values here are purely for UI display. Backend will recompute for audit safety.
 */
export const useItemTotals = ({ quantity, rate, discountPercent, taxType, gstRate }: ItemTotalsParams) => {
  const [subtotal, setSubtotal] = useState(0);       // rate × qty (before discount)
  const [discountValue, setDiscountValue] = useState(0);
  const [taxableAmount, setTaxableAmount] = useState(0);
  const [taxAmount, setTaxAmount] = useState(0);
  const [cgst, setCgst] = useState(0);
  const [sgst, setSgst] = useState(0);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const qty = parseCurrency(quantity) || 0;
    const price = parseCurrency(rate) || 0;
    const gRate = typeof gstRate === 'number' && !isNaN(gstRate) ? gstRate : 0;

    const sub = qty * price;

    const discPercent = parseCurrency(discountPercent) || 0;
    const discVal = (sub * discPercent) / 100;

    let taxable = 0;
    let gstVal = 0;
    let lineTotal = 0;

    // FOLLOWING FORMULAS ARE PER REQUIREMENT
    // Case 1: WITHOUT_TAX -> only taxable, no GST
    if (taxType === 'WITHOUT_TAX' || gRate === 0) {
      taxable = sub - discVal;
      gstVal = 0;
      lineTotal = taxable;
    }
    // Case 2: TAX_EXCLUSIVE -> rate is before GST
    else if (taxType === 'TAX_EXCLUSIVE') {
      taxable = sub - discVal;
      gstVal = (taxable * gRate) / 100;
      lineTotal = taxable + gstVal;
    }
    // Case 3: TAX_INCLUSIVE -> rate already includes GST
    else {
      // totalAmount = rate × qty (after discount)
      lineTotal = sub - discVal;
      // taxableAmount = total * 100 / (100 + gstRate)
      taxable = lineTotal * (100 / (100 + gRate));
      gstVal = lineTotal - taxable;
    }

    const halfGst = gstVal / 2; // split equally into CGST and SGST

    setSubtotal(sub);
    setDiscountValue(discVal);
    setTaxableAmount(taxable);
    setTaxAmount(gstVal);
    setCgst(halfGst);
    setSgst(halfGst);
    setTotal(lineTotal);
  }, [quantity, rate, discountPercent, taxType, gstRate]);

  return { subtotal, discountValue, taxableAmount, taxAmount, cgst, sgst, total };
};

