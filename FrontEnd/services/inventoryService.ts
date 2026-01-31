import axios from "axios";
import Constants from "expo-constants";
import { getToken as getAuthTokenFromUtil, clearToken } from "../utils/auth";
import { getToken } from "../utils/auth";
import { getApiBase } from "../config/api";

// ==============================
// === API BASE CONFIGURATION ===
// ==============================
const API_BASE_URL = getApiBase();

// Token management
let authToken: string | null = null;

// Create axios instance
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// We now pull the JWT directly from utils/auth to ensure consistency with login
export const setAuthToken = async (token: string | null) => {
  authToken = token;
};

export const getAuthToken = async (): Promise<string | null> => {
  // Always get fresh token from storage to ensure it's current
  const token = await getToken();
  console.log('🔑 Retrieved token from storage:', token ? token.substring(0, 20) + '...' : 'null');
  return token;
};

// ==============================
// === AXIOS INTERCEPTORS ===
// ==============================
apiClient.interceptors.request.use(
  async (config) => {
    try {
      const token = await getAuthToken();
      console.log('🔑 Auth attached (categories)? =>', !!token, config.method, config.url);
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        console.log('✅ JWT token attached to request');
      } else {
        console.warn('⚠️ No JWT token found for request');
      }
    } catch (error) {
      console.error("Error setting auth token:", error);
    }
    return config;
  },
  (error) => {
    console.error("Request interceptor error:", error);
    return Promise.reject(error);
  }
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // 🔁 Handle token refresh if expired
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      console.log("🔄 Token expired, attempting refresh...");
      try {
        // For now, just clear the token and ask user to login again
        // TODO: Implement proper refresh token mechanism
        console.error("Session expired. Please login again.");
        setAuthToken(null);
        // Clear token from AsyncStorage
        await clearToken();
        return Promise.reject(new Error("Session expired. Please login again."));
      } catch (refreshError) {
        console.error("Token refresh failed:", refreshError);
        return Promise.reject(refreshError);
      }
    }

    // ❌ Handle API errors gracefully
    if (error.response) {
      switch (error.response.status) {
        case 400:
          console.error("Bad Request:", error.response.data?.message || "Invalid request");
          break;
        case 401:
          console.error("Unauthorized - Please login again");
          break;
        case 403:
          console.error("Forbidden - Insufficient permissions");
          console.error("This might indicate:");
          console.error("1. Token has expired (most likely)");
          console.error("2. User doesn't have required role");
          console.error("3. Token is invalid");
          console.error("💡 Solution: Please log in again to get a fresh token");
          break;
        case 404:
          console.error("Resource not found");
          break;
        case 500:
          console.error("Server error - Please try again later");
          break;
        default:
          console.error("Unexpected error:", error.message);
      }
    } else if (error.request) {
      console.error("No response received from server");
    } else {
      console.error("Error setting up request:", error.message);
    }
    return Promise.reject(error);
  }
);

// ==============================
// === TYPES ===
// ==============================
export type Unit = {
  id: number;
  name: string;
  short_name: string;
  allow_decimal: boolean;
  created_at: string;
  updated_at: string;
};

export type Category = {
  id: number;
  name: string;
  description?: string | null;
  created_at: string;
  updated_at: string;
};

export type Tax = {
  id: number;
  name: string;
  rate: number;
  created_at: string;
  updated_at: string;
};

export type ItemVariant = {
  id: number;
  item_id: number;
  name: string;
  sku?: string | null;
  created_at: string;
  updated_at: string;
};

export type ItemPrice = {
  id: number;
  item_id: number;
  price: number;
  tax_id?: number | null;
  tax_type: "inclusive" | "exclusive";
  created_at: string;
  updated_at: string;
};

export type ItemStock = {
  id: number;
  item_id: number;
  variant_id?: number | null;
  quantity: number;
  created_at: string;
  updated_at: string;
};

export type ItemDiscount = {
  id: number;
  item_id: number;
  discount_type: "fixed" | "percentage";
  discount_amount: number;
  created_at: string;
  updated_at: string;
};

// 🔹 HSN MASTER
export type HsnMaster = {
  id: number;
  itemCode?: string | null;
  itemName?: string | null;
  itemType?: string | null;
  hsnCode: string;
  taxRate: number;
  createdDate?: string;
  lastUpdated?: string;
};

export type StockTransaction = {
  id: string;
  type: 'Opening stock' | 'Purchase' | 'Sales' | 'Stock Adjustment';
  date: string;
  quantity: number;
  amount: number;
  balance: number;
};

export type Item = {
  id?: number;
  name: string;
  code?: string;
  category?: any; // Backend returns Category object
  hsnSacCode?: string;
  expiryDate: string; // ISO date string
  purchasePrice: number;
  MaximumRetailPrice?: number;
  salePrice: number;
  salePriceMode: 'WITH_TAX' | 'WITHOUT_TAX';
  primaryUnit: string;
  quantity: number;
  taxRate?: number;
  taxType?: string;
  discountAmount?: number;
  discountPercentage?: number;
  discountType?: 'AMOUNT' | 'PERCENTAGE';
  secondaryUnit?: string;
  // Additional backend fields
  salePriceWithoutTax?: number;
  salePriceWithTax?: number;
  finalPrice?: number;
  createdDate?: string;
  lastUpdated?: string;
};

// ==============================
// === INVENTORY SERVICE ===
// ==============================

export const inventoryService = {
  // 🔹 ITEMS
  async getItems(): Promise<Item[]> {
    const response = await apiClient.get("/api/v1/items");
    return response.data;
  },

  async getItemById(id: number): Promise<Item> {
    const response = await apiClient.get(`/api/v1/items/${id}`);
    return response.data;
  },

  async createItem(itemData: any): Promise<Item> {
    console.log('POST /api/v1/items payload =>', itemData);
    try {
      const response = await apiClient.post('/api/v1/items', itemData);
      console.log('✅ Item creation response:', response.data);
      console.log('✅ Response status:', response.status);
      return response.data;
    } catch (error: any) {
      console.error('❌ Item creation error:', error);
      console.error('❌ Error response:', error.response?.data);
      console.error('❌ Error status:', error.response?.status);
      throw error;
    }
  },

  // Create inventory for an existing item (aligns with backend: /api/v1/inventory/add-existing)
  async addExistingItemToInventory(payload: {
    itemId: number;
    openingStock?: number;
    currentStock?: number;
    minStockQuantity?: number;
    reorderLevel?: number;
    itemLocation?: string;
    userId: number;
    isActive?: boolean;
  }): Promise<any> {
    try {
      const response = await apiClient.post('/api/v1/inventory/add-existing', payload);
      return response.data;
    } catch (error: any) {
      console.error('❌ add-existing inventory error:', error.response?.data || error.message);
      throw error;
    }
  },

  async updateItem(id: number, itemData: Partial<Item>): Promise<Item> {
    const response = await apiClient.put(`/api/v1/items/${id}`, itemData);
    return response.data;
  },

  // Update inventory fields (minStockQuantity, reorderLevel, etc.)
  async updateInventoryFields(payload: {
    itemId: number;
    minStockQuantity?: number | null;
    reorderLevel?: number | null;
    itemLocation?: string | null;
    isActive?: boolean;
    userId: number;
  }): Promise<any> {
    const response = await apiClient.put('/api/v1/inventory/update-fields', payload);
    return response.data;
  },

  async deleteItem(id: number): Promise<void> {
    await apiClient.delete(`/api/v1/items/${id}`);
  },

  // 🔹 CATEGORIES
  async getCategories(): Promise<Category[]> {
    const response = await apiClient.get("/api/v1/categories");
    // Convert Long IDs to numbers for frontend compatibility
    return response.data.map((category: any) => ({
      ...category,
      id: category.id ? parseInt(category.id) : 0
    }));
  },

  async createCategory(name: string, description?: string): Promise<Category> {
    const response = await apiClient.post("/api/v1/categories", { name, description });
    // Convert Long ID to number for frontend compatibility
    return {
      ...response.data,
      id: response.data.id ? parseInt(response.data.id) : 0
    };
  },

  // 🔹 UNITS
  async getUnits(): Promise<Unit[]> {
    // Backend for Units is on /api/units (Spring Boot module)
    const response = await apiClient.get("/api/units");
    return response.data;
  },

  // Create a Unit in backend (maps to Unit.java)
  async createUnit(payload: { unitName: string; shortName: string; conversionRatio?: number | null }): Promise<any> {
    const response = await apiClient.post("/api/units", payload);
    return response.data;
  },

  // Update an existing Unit
  async updateUnitRecord(id: number, payload: { unitName: string; shortName: string; conversionRatio?: number | null }): Promise<any> {
    const response = await apiClient.put(`/api/units/${id}`, payload);
    return response.data;
  },

  // 🔹 TAXES
  async getTaxes(): Promise<Tax[]> {
    const response = await apiClient.get("/api/v1/taxes");
    return response.data;
  },

  // 🔹 VARIANTS
  async getItemVariants(itemId: number): Promise<ItemVariant[]> {
    const response = await apiClient.get(`/api/v1/items/${itemId}/variants`);
    return response.data;
  },

  async createItemVariant(itemId: number, variantData: Omit<ItemVariant, "id" | "item_id" | "created_at" | "updated_at">): Promise<ItemVariant> {
    const response = await apiClient.post(`/api/v1/items/${itemId}/variants`, variantData);
    return response.data;
  },

  // 🔹 PRICES
  async getItemPrices(itemId: number): Promise<ItemPrice[]> {
    const response = await apiClient.get(`/api/v1/items/${itemId}/prices`);
    return response.data;
  },

  async updateItemPrice(itemId: number, priceId: number, priceData: Partial<ItemPrice>): Promise<ItemPrice> {
    const response = await apiClient.put(`/api/v1/items/${itemId}/prices/${priceId}`, priceData);
    return response.data;
  },

  // 🔹 STOCK
  async getItemStock(itemId: number, variantId?: number): Promise<ItemStock[]> {
    const url = variantId
      ? `/api/v1/items/${itemId}/stock?variant_id=${variantId}`
      : `/api/v1/items/${itemId}/stock`;
    const response = await apiClient.get(url);
    return response.data;
  },

  async updateItemStock(itemId: number, stockData: { variant_id?: number; quantity: number }): Promise<ItemStock> {
    const response = await apiClient.post(`/api/v1/items/${itemId}/stock`, stockData);
    return response.data;
  },

  // Create a standalone inventory record (InventoryDTO) when creating/updating item stock/metadata
  async createInventory(inventoryData: any): Promise<any> {
    // NOTE: Backend path uses singular: /api/v1/inventory/add
    const response = await apiClient.post(`/api/v1/inventory/add`, inventoryData);
    return response.data;
  },

  // 🔹 DISCOUNTS
  async getItemDiscounts(itemId: number): Promise<ItemDiscount[]> {
    const response = await apiClient.get(`/api/v1/items/${itemId}/discounts`);
    return response.data;
  },

  // 🔹 INVENTORY: Update stock for an item (add/reduce)
  async updateInventoryStock(payload: { itemId: number; quantity: number; isSale: boolean; userId: number }): Promise<any> {
    // Backend expects: { itemId, quantity, isSale, userId }
    console.log('📤 Updating inventory stock:', payload);
    console.log('📤 Endpoint: POST /api/v1/inventory/update');
    
    try {
      const token = await getAuthToken();
      console.log('🔑 Token status:', token ? `Present (${token.substring(0, 20)}...)` : 'MISSING');
      
      const response = await apiClient.post('/api/v1/inventory/update', payload);
      console.log('✅ Stock update successful:', response.status);
      return response.data;
    } catch (error: any) {
      console.error('❌ Stock update error:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        headers: error.response?.headers
      });
      
      // Check if it's an "Inventory not found" error
      const errorMessage = error.response?.data?.message || error.message || '';
      if (errorMessage.includes('Inventory not found')) {
        // Map this to a more user-friendly error
        const customError = new Error('Inventory not found');
        (customError as any).response = {
          ...error.response,
          data: {
            ...error.response?.data,
            message: 'Inventory record not found for this item. Please add this item to your inventory first.'
          }
        };
        throw customError;
      }
      
      throw error;
    }
  },

  async createItemDiscount(itemId: number, discountData: Omit<ItemDiscount, "id" | "item_id" | "created_at" | "updated_at">): Promise<ItemDiscount> {
    const response = await apiClient.post(`/api/v1/items/${itemId}/discounts`, discountData);
    return response.data;
  },

  async deleteItemDiscount(itemId: number, discountId: number): Promise<void> {
    await apiClient.delete(`/api/v1/items/${itemId}/discounts/${discountId}`);
  },

  // 🔹 SEARCH
  async searchItems(query: string): Promise<Item[]> {
    const response = await apiClient.get("/api/v1/items/search", { params: { q: query } });
    return response.data;
  },

  // 🔹 BULK OPERATIONS
  async bulkUpdateItems(items: Array<{ id: number } & Partial<Item>>): Promise<Item[]> {
    // Backend may not support PATCH; use POST for bulk update compatibility
    const response = await apiClient.post("/api/v1/items/bulk-update", { items });
    return response.data;
  },

  async importItems(items: Array<Omit<Item, "id" | "created_at" | "updated_at">>): Promise<Item[]> {
    const response = await apiClient.post("/api/v1/items/import", { items });
    return response.data;
  },

  // 🔹 REPORTS
  async getLowStockReport(threshold: number = 10): Promise<Array<Item & { current_stock: number }>> {
    const response = await apiClient.get("/api/v1/reports/low-stock", { params: { threshold } });
    return response.data;
  },

  // 🔹 LOW STOCK ALERTS (from Inventory table)
  async getLowStockAlerts(): Promise<Array<{
    itemId: number;
    itemName: string;
    currentStock: number;
    minStockQuantity: number;
  }>> {
    console.log(`GET /api/v1/inventory/low-stock`);
    try {
      const response = await apiClient.get(`/api/v1/inventory/low-stock`);
      console.log('✅ Low stock alerts response:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('❌ Low stock alerts error:', error);
      console.error('❌ Error response:', error.response?.data);
      throw error;
    }
  },

  // 🔹 HSN MASTER
  async getHsnMasterList(): Promise<HsnMaster[]> {
    console.log("GET /api/hsn-master");
    const response = await apiClient.get("/api/hsn-master");
    return response.data;
  },

  // 🔹 ITEM-WISE PROFIT & LOSS
  async getItemWiseProfitLoss(
    startDate?: string, 
    endDate?: string
  ): Promise<Array<{
    itemId: number;
    itemName: string;
    profitLoss: number;
    totalRevenue: number;
    totalCost: number;
    totalQuantitySold: number;
  }>> {
    console.log(`GET /api/v1/inventory/item-wise-pnl`);
    try {
      const params: any = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      
      const response = await apiClient.get(`/api/v1/inventory/item-wise-pnl`, { params });
      console.log('✅ Item-wise P&L response:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('❌ Item-wise P&L error:', error);
      console.error('❌ Error response:', error.response?.data);
      throw error;
    }
  },

  // 🔹 ITEM DETAILS REPORT
  async getItemDetails(
    startDate?: string,
    endDate?: string,
    itemName?: string
  ): Promise<Array<{
    date: string;
    itemId: number;
    itemName: string;
    saleQty: number;
    purchaseQty: number;
    adjustQty: number;
    closingQty: number;
  }>> {
    console.log(`GET /api/v1/inventory/item-details`);
    try {
      const params: any = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (itemName) params.itemName = itemName;
      
      const response = await apiClient.get(`/api/v1/inventory/item-details`, { params });
      console.log('✅ Item details response:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('❌ Item details error:', error);
      console.error('❌ Error response:', error.response?.data);
      throw error;
    }
  },

  async getStockMovementReport(itemId: number, startDate: string, endDate: string): Promise<any> {
    const response = await apiClient.get(`/api/v1/reports/stock-movement/${itemId}`, {
      params: { start_date: startDate, end_date: endDate },
    });
    return response.data;
  },

  // 🔹 AUTH TESTING
  async testAuth(): Promise<boolean> {
    try {
      console.log("🧪 Testing authentication...");
      const token = await getAuthToken();
      console.log("🧪 Current token:", token ? token.substring(0, 20) + '...' : 'null');
      
      const response = await apiClient.get("/api/v1/auth/validate");
      console.log("✅ Auth test successful:", response.status);
      return true;
    } catch (error: any) {
      console.error("❌ Auth test failed:", error.response?.status, error.response?.data);
      console.error("❌ Auth test error message:", error.message);
      return false;
    }
  },

  // 🔹 INVENTORY OPERATIONS
  async getInventoryByUser(): Promise<any[]> {
    console.log(`GET /api/v1/inventory`);
    try {
      const response = await apiClient.get(`/api/v1/inventory`);
      console.log('✅ Inventory fetch response:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('❌ Inventory fetch error:', error);
      console.error('❌ Error response:', error.response?.data);
      throw error;
    }
  },

  async updateInventoryStatus(itemId: number, isActive: boolean): Promise<any> {
    // POST with query params for compatibility
    const response = await apiClient.post('/api/v1/inventory/status', null, {
      params: { itemId, isActive }
    });
    return response.data;
  },

  // 🔹 INVENTORY WITH STOCK DETAILS
  async createItemWithInventory(inventoryData: {
    itemName: string;
    itemCode?: string;
    category?: string;
    hsnSacCode?: string;
    salePrice: number;
    purchasePrice: number;
    maximumRetailPrice?: number;
    salePriceMode?: string;
    taxRate?: number;
    taxType?: string;
    discountAmount?: number;
    discountPercentage?: number;
    discountType?: string;
    primaryUnit?: string;
    secondaryUnit?: string;
    quantity?: number;
    expiryDate?: string;
    openingStock?: number;
    asOfDate?: string;
    minStockQuantity?: number;
    reorderLevel?: number;
    itemLocation?: string;
    isActive?: boolean;
    userId: number;
  }): Promise<any> {
    console.log('POST /api/v1/inventory/add payload =>', inventoryData);
    try {
      const response = await apiClient.post('/api/v1/inventory/add', inventoryData);
      console.log('✅ Inventory creation response:', response.data);
      console.log('✅ Response status:', response.status);
      return response.data;
    } catch (error: any) {
      console.error('❌ Inventory creation error:', error);
      console.error('❌ Error response:', error.response?.data);
      console.error('❌ Error status:', error.response?.status);
      throw error;
    }
  },

  async getTransactions(itemId: number): Promise<StockTransaction[]> {
    const response = await apiClient.get('/api/v1/inventory/stock-transactions', {
      params: { itemId }
    });
    return response.data;
  }
};

// ✅ Development Helper
export const setTestAuthToken = (token: string) => {
  setAuthToken(token);
  console.log("✅ Test token set for development");
};

export default inventoryService;
