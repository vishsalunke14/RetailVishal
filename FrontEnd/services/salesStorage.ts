import AsyncStorage from '@react-native-async-storage/async-storage';


const SALES_KEY = 'saved_sales';

export interface SaleData {
  id: string;
  invoiceNumber: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  paymentMode: 'Credit' | 'Cash';
  totalAmount: string;
  receivedAmount?: string;
  balanceDue?: string;
  date: string;
  transactionType?: 'Sale Order' | 'Delivery Challan' | 'Sale Invoice' | 'Sale Return' | 'Payment-In';
  items: Array<{
    itemName: string;
    quantity: string;
    unit: string;
    rate: string;
    tax: string;
  }>;
  userId: string;
}

// Save sale data
export const saveSale = async (saleData: SaleData) => {
  try {
    const existingSales = await getSales();
    const updatedSales = [saleData, ...existingSales]; // Add new sale at the beginning
    await AsyncStorage.setItem(SALES_KEY, JSON.stringify(updatedSales));
    return true;
  } catch (error) {
    console.error('Error saving sale:', error);
    return false;
  }
};

// Get all sales
export const getSales = async (): Promise<SaleData[]> => {
  try {
    const salesJson = await AsyncStorage.getItem(SALES_KEY);
    return salesJson ? JSON.parse(salesJson) : [];
  } catch (error) {
    console.error('Error getting sales:', error);
    return [];
  }
};

// Get sales for a specific user
export const getSalesByUser = async (userId: string): Promise<SaleData[]> => {
  try {
    const allSales = await getSales();
    return allSales.filter(sale => sale.userId === userId);
  } catch (error) {
    console.error('Error getting sales by user:', error);
    return [];
  }
};

// Clear all sales (for testing)
export const clearSales = async () => {
  try {
    await AsyncStorage.removeItem(SALES_KEY);
    return true;
  } catch (error) {
    console.error('Error clearing sales:', error);
    return false;
  }
};

import { listInvoices, InvoiceResponseDTO } from './invoice';

// Fetch bills from Backend API
export const fetchBillsFromAPI = async (userId?: string): Promise<SaleData[]> => {
  try {
    console.log('Fetching bills from Backend API...');
    const response = await listInvoices({
      page: 0,
      size: 1000,
      sort: 'date,desc'
    });

    const bills: InvoiceResponseDTO[] = response.content || [];
    console.log('Fetched bills from Backend:', bills.length);

    return bills.map((invoice) => ({
      id: invoice.id.toString(),
      invoiceNumber: invoice.invoiceNumber,
      customerName: invoice.customerName || "Cash Sale",
      customerPhone: invoice.customerPhone || undefined,
      customerEmail: undefined, // Not in DTO currently
      paymentMode: invoice.status === 'CASH' ? 'Cash' : 'Credit',
      totalAmount: invoice.grandTotal.toString(),
      receivedAmount: invoice.paidAmount.toString(),
      balanceDue: invoice.remainingAmount.toString(),
      date: invoice.invoiceDate,
      transactionType: 'Sale Invoice',
      items: invoice.items.map((item) => ({
        itemName: item.itemName,
        quantity: item.quantity.toString(),
        unit: 'qty', // Default unit as backend DTO doesn't specify
        rate: item.price.toString(),
        tax: (item.gstRate !== undefined && item.gstRate !== null) ? item.gstRate.toString() : '0'
      })),
      userId: userId || '' // invoice.userId is not in DTO, assuming caller context or current user
    }));
  } catch (error) {
    console.error('Error fetching bills from Backend API:', error);
    return [];
  }
};

// Get sales including bills from API
export const getSalesWithBills = async (userId: string): Promise<SaleData[]> => {
  try {
    // Get sales from AsyncStorage
    const localSales = await getSalesByUser(userId);

    // Get bills from AI service API
    const bills = await fetchBillsFromAPI(userId);

    // Merge and sort: Prioritize bills from API as they are the source of truth
    // This ensures that if an invoice exists in both (local has outdated 960, API has 955),
    // we use the API version.
    const allSales = [...bills, ...localSales];

    // Debug: Log merged sales
    console.log('Merged sales count:', allSales.length);
    if (allSales.length > 0) {
      console.log('First sale:', {
        invoiceNumber: allSales[0].invoiceNumber,
        customerName: allSales[0].customerName,
        totalAmount: allSales[0].totalAmount,
        hasCustomerName: !!allSales[0].customerName,
        hasTotalAmount: !!allSales[0].totalAmount
      });
    }

    // Remove duplicates based on invoice number
    const uniqueSales = allSales.reduce((acc, sale) => {
      const existing = acc.find(s => s.invoiceNumber === sale.invoiceNumber);
      if (!existing) {
        // Ensure required fields are present and properly formatted
        if (!sale.customerName || sale.customerName.trim() === '') {
          sale.customerName = "Cash Sale";
        }

        // Ensure totalAmount is a valid string number
        if (!sale.totalAmount || sale.totalAmount === '') {
          sale.totalAmount = "0";
        } else {
          // Convert to string and ensure it's a valid number
          const amount = parseFloat(sale.totalAmount.toString());
          if (isNaN(amount)) {
            console.warn('Invalid totalAmount for sale:', sale.invoiceNumber, sale.totalAmount);
            sale.totalAmount = "0";
          } else {
            sale.totalAmount = amount.toString();
          }
        }

        // Debug: Log each sale being added
        console.log('Adding sale to unique list:', {
          invoiceNumber: sale.invoiceNumber,
          customerName: sale.customerName,
          totalAmount: sale.totalAmount,
          totalAmountType: typeof sale.totalAmount
        });

        acc.push(sale);
      }
      return acc;
    }, [] as SaleData[]);

    // Sort by date (newest first)
    uniqueSales.sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return dateB - dateA;
    });

    return uniqueSales;
  } catch (error) {
    console.error('Error getting sales with bills:', error);
    return await getSalesByUser(userId); // Fallback to local sales only
  }
};
