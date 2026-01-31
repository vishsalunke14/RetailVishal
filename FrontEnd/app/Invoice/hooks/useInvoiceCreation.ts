import { useState, useCallback } from 'react';
import { createInvoice, getInvoice } from '../../../services/invoice';
import { saveSale, type SaleData } from '../../../services/salesStorage';
import { SaleItem } from './useInvoiceCalculations';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

interface CreateInvoicePayload {
  date: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  status: string;
  paidAmount?: number;
  totalAmount: number;
  taxAmount: number;
  grandTotal: number;
  items: Array<{
    itemName: string;
    description?: string;
    quantity: number;
    unitPrice: number;
    taxRate: number;
  }>;
  description?: string;
  supplyState?: string;
}

export const useInvoiceCreation = () => {
  const { showAlert } = useAppAlert();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createInvoiceData = useCallback(async (
    payload: CreateInvoicePayload,
    saleData?: Partial<SaleData>
  ) => {
    try {
      setIsSaving(true);
      setError(null);

      const created = await createInvoice(payload as any);
      
      if (created?.zeroStockItems?.length) {
        showAlert({
          type: 'error',
          title: 'Stock Alert',
          message: `${created.zeroStockItems.join(", ")} stock is 0. Please restock before taking more orders.`,
        });
      }

      // Fetch full invoice to ensure items are populated
      const detailed = await getInvoice(created.id);
      
      // Save sale data locally if provided
      if (saleData) {
        const saleDataToSave: SaleData = {
          id: created.id.toString(),
          invoiceNumber: created.invoiceNumber || '',
          customerName: payload.customerName || "Cash Sale",
          customerPhone: payload.customerPhone,
          customerEmail: payload.customerEmail,
          paymentMode: payload.status === 'CREDIT' ? 'Credit' : 'Cash',
          totalAmount: payload.totalAmount.toString(),
          receivedAmount: payload.paidAmount?.toString(),
          balanceDue: (payload.grandTotal - (payload.paidAmount || 0)).toString(),
          date: payload.date,
          items: payload.items.map(it => ({
            itemName: it.itemName,
            quantity: it.quantity.toString(),
            unit: 'pcs',
            rate: it.unitPrice.toString(),
            tax: it.taxRate > 0 ? `GST ${it.taxRate}%` : 'Without Tax',
          })),
          userId: saleData.userId || '1',
        };
        
        await saveSale(saleDataToSave);
      }

      return { success: true, invoice: created, detailed };
    } catch (e: any) {
      const serverMessage = e?.response?.data?.message || e?.response?.data?.error || e?.response?.data?.title;
      const normalizedMessage = serverMessage?.toLowerCase() ?? '';
      
      let errorMessage = 'Something went wrong. Please try again.';
      if (normalizedMessage.includes('stock is 0') || normalizedMessage.includes('inventory')) {
        errorMessage = 'Stock is 0 please re fill stock';
      } else if (serverMessage) {
        errorMessage = serverMessage;
      }

      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsSaving(false);
    }
  }, []);

  return { createInvoiceData, isSaving, error };
};

