import { SaleItem } from '../hooks/useInvoiceCalculations';
import { parseCurrency, formatDate } from './invoiceUtils';

interface InvoiceHtmlParams {
  items: SaleItem[];
  invoiceNo: string;
  selectedDate: Date;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  businessName: string;
  businessEmail: string;
  paymentMode: 'Credit' | 'Cash';
  receivedAmount: string;
  balanceDue: string;
  totalAmount: string;
}

// Helper: derive per-line amounts safely (fallback to legacy tax string if needed)
function computeLine(item: SaleItem) {
  const qty = parseCurrency(item.quantity || "0");
  const rate = parseCurrency(item.rate || "0");
  const subtotal = qty * rate;

  const gstRate = typeof item.gstRate === 'number' ? item.gstRate : 0;
  const taxType = item.taxType || 'TAX_EXCLUSIVE';

  // If we have explicit fields from addItems/useItemTotals, prefer them
  if (typeof item.taxableAmount === 'number' && typeof item.taxAmount === 'number') {
    const taxable = item.taxableAmount;
    const gstAmount = item.taxAmount;
    const cgst = typeof item.cgst === 'number' ? item.cgst : gstAmount / 2;
    const sgst = typeof item.sgst === 'number' ? item.sgst : gstAmount / 2;
    const total = typeof item.total === 'number' ? item.total : taxable + gstAmount;
    return { qty, rate, taxable, gstAmount, cgst, sgst, total, gstRate, taxType };
  }

  // Fallback: compute from taxType + gstRate if available
  let taxable = subtotal;
  let gstAmount = 0;
  if (taxType === 'TAX_INCLUSIVE' && gstRate > 0) {
    taxable = subtotal * (100 / (100 + gstRate));
    gstAmount = subtotal - taxable;
  } else if (taxType === 'TAX_EXCLUSIVE' && gstRate > 0) {
    gstAmount = (taxable * gstRate) / 100;
  }
  const cgst = gstAmount / 2;
  const sgst = gstAmount / 2;
  const total = taxType === 'TAX_INCLUSIVE' ? subtotal : taxable + gstAmount;
  return { qty, rate, taxable, gstAmount, cgst, sgst, total, gstRate, taxType };
}

export const buildInvoiceHtml = (params: InvoiceHtmlParams): string => {
  const {
    items,
    invoiceNo,
    selectedDate,
    customerName,
    customerPhone,
    customerEmail,
    businessName,
    businessEmail,
    paymentMode,
    receivedAmount,
    balanceDue,
    totalAmount,
  } = params;

  const rows = items
    .map((it) => {
      const line = computeLine(it);
      return `
        <tr>
          <td style="padding: 4px 0;">
            <div style="font-weight: 700;">${it.itemName}</div>
            <div style="font-size: 10px; color: #666;">
              ${line.qty} ${it.unit || "pcs"} × ₹${line.rate.toFixed(2)}
            </div>
            <div style="font-size: 10px; color: #666; margin-top: 2px;">
              HSN: ${it.hsnCode || "-"} | GST @ ${line.gstRate?.toFixed(2) || "0"}% (${line.taxType})
            </div>
            <div style="font-size: 10px; color: #666; margin-top: 2px;">
              Taxable: ₹${line.taxable.toFixed(2)} | GST: ₹${line.gstAmount.toFixed(2)} (CGST ₹${line.cgst.toFixed(2)} + SGST ₹${line.sgst.toFixed(2)})
            </div>
          </td>
          <td style="text-align: right; padding: 4px 0; font-weight: 700;">₹${line.total.toFixed(2)}</td>
        </tr>`;
    })
    .join("");

  const received = paymentMode === "Credit" ? (receivedAmount || "0") : "0";
  const balance = paymentMode === "Credit" ? balanceDue : totalAmount;
  
  let totalTaxable = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  items.forEach((item) => {
    const line = computeLine(item);
    totalTaxable += line.taxable;
    totalCgst += line.cgst;
    totalSgst += line.sgst;
  });
  const totalTaxAmount = totalCgst + totalSgst; // IGST is 0 in current flow
  const grandTotal = totalTaxable + totalTaxAmount;

  return `<!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta charset="UTF-8" />
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;700&display=swap" rel="stylesheet">
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          
          @media screen {
            body { 
              font-family: 'Roboto', sans-serif;
              font-weight: 400;
              width: 100%;
              max-width: 300px;
              margin: 0 auto;
              padding: 16px;
              font-size: 12px;
              line-height: 1.4;
              color: #000;
              background: #fff;
            }
          }
          
          @media print {
            @page {
              size: 58mm auto;
              margin: 0;
              padding: 0;
            }
            * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              color-adjust: exact !important;
            }
            body { 
              font-family: 'Roboto', sans-serif;
              font-weight: 400;
              width: 58mm !important;
              max-width: 58mm !important;
              padding: 8px;
              font-size: 11px;
              line-height: 1.3;
              color: #000;
              background: #fff;
              margin: 0 auto;
              display: block;
            }
            .header { page-break-inside: avoid; page-break-after: avoid; }
            .totals { page-break-inside: avoid; page-break-before: avoid; }
            .footer { page-break-inside: avoid; page-break-before: avoid; }
            table { page-break-inside: avoid; }
          }
          
          body { 
            font-family: 'Roboto', sans-serif;
            font-weight: 400;
            width: 100%;
            max-width: 300px;
            margin: 0 auto;
            padding: 16px;
            font-size: 12px;
            line-height: 1.4;
            color: #000;
            background: #fff;
            display: block;
            overflow-x: hidden;
          }
          
          .header { 
            text-align: center; 
            border-bottom: 1px dashed #000; 
            padding-bottom: 8px; 
            margin-bottom: 8px; 
          }
          .business-name { 
            font-size: 16px; 
            font-weight: 700; 
            margin-bottom: 4px; 
            word-wrap: break-word;
          }
          .business-info { 
            font-size: 10px; 
            color: #333; 
            word-wrap: break-word;
          }
          .divider { 
            border-top: 1px dashed #000; 
            margin: 8px 0; 
          }
          .section { 
            margin: 6px 0; 
          }
          .section-title { 
            font-weight: 700; 
            font-size: 11px; 
            margin-bottom: 4px; 
          }
          .invoice-info { 
            display: flex; 
            justify-content: space-between; 
            margin: 4px 0; 
            font-size: 11px; 
            flex-wrap: wrap;
          }
          table { 
            width: 100%; 
            border-collapse: collapse; 
            margin: 8px 0; 
          }
          table td { 
            padding: 4px 0; 
            border-bottom: 1px dashed #ccc; 
            word-wrap: break-word;
          }
          table td:first-child {
            width: 60%;
          }
          table td:last-child {
            width: 40%;
            text-align: right;
          }
          .totals { 
            margin-top: 8px; 
            border-top: 1px solid #000; 
            padding-top: 8px; 
          }
          .total-row { 
            display: flex; 
            justify-content: space-between; 
            margin: 4px 0; 
            font-size: 12px; 
          }
          .total-row.final { 
            font-weight: 700; 
            font-size: 14px; 
            border-top: 1px dashed #000; 
            padding-top: 8px; 
            margin-top: 8px; 
          }
          .footer { 
            text-align: center; 
            margin-top: 12px; 
            font-size: 10px; 
            border-top: 1px dashed #000; 
            padding-top: 8px; 
          }
          .payment-info { 
            margin-top: 8px; 
            padding-top: 8px; 
            border-top: 1px dashed #000; 
          }
          .payment-row { 
            display: flex; 
            justify-content: space-between; 
            margin: 3px 0; 
            font-size: 11px; 
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="business-name">${businessName || "Retail Billing"}</div>
          <div class="business-info">${businessEmail || ""}</div>
        </div>

        <div class="divider"></div>

        <div class="section">
          <div class="section-title">TAX INVOICE</div>
          <div class="invoice-info">
            <span>Invoice #: ${invoiceNo || "-"}</span>
            <span>Date: ${formatDate(selectedDate)}</span>
          </div>
        </div>

        <div class="divider"></div>

        <div class="section">
          <div class="section-title">Bill To:</div>
          <div style="font-size: 11px;">${customerName || "Cash Sale"}</div>
          ${customerPhone ? `<div style="font-size: 10px; color: #666;">Ph: ${customerPhone}</div>` : ''}
          ${customerEmail ? `<div style="font-size: 10px; color: #666;">${customerEmail}</div>` : ''}
        </div>

        <div class="divider"></div>

        <table>
          <thead>
            <tr>
              <td style="font-weight: 700; border-bottom: 1px solid #000;">Item</td>
              <td style="text-align: right; font-weight: 700; border-bottom: 1px solid #000;">Amount</td>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>

        <div class="totals">
          <div class="total-row"><span>Taxable:</span><span>₹${totalTaxable.toFixed(2)}</span></div>
          <div class="total-row"><span>CGST:</span><span>₹${totalCgst.toFixed(2)}</span></div>
          <div class="total-row"><span>SGST:</span><span>₹${totalSgst.toFixed(2)}</span></div>
          <div class="total-row"><span>GST Total:</span><span>₹${totalTaxAmount.toFixed(2)}</span></div>
          <div class="total-row final"><span>Grand Total:</span><span>₹${grandTotal.toFixed(2)}</span></div>
        </div>

        <div class="payment-info">
          ${paymentMode === "Credit" ? `
          <div class="payment-row">
            <span>Received:</span>
            <span>₹${parseCurrency(received).toFixed(2)}</span>
          </div>
          <div class="payment-row" style="font-weight: 700;">
            <span>Balance:</span>
            <span>₹${Math.abs(parseCurrency(balance)).toFixed(2)}</span>
          </div>
          ` : `
          <div class="payment-row" style="font-weight: 700;">
            <span>Payment Mode:</span>
            <span>CASH</span>
          </div>
          `}
        </div>

        <div class="footer">
          <div style="margin-bottom: 4px;">Thank you for your business!</div>
          <div>${new Date().toLocaleString()}</div>
        </div>
      </body>
    </html>`;
};

