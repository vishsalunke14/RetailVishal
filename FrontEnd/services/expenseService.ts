import api from './api';
import { getUserData } from '../utils/auth';

export type ExpenseDTO = {
  expenseNo: string;
  itemId: number;
  expenseDate: string; // ISO date string
  category: string;
  description: string;
  checkNo?: string;
  cash?: number;
  cheque?: number;
  quantity: number;
  rate: number;
  amount: number;
  userId: number;
};

export type ExpenseRequestDTO = {
  expenseNo: string;
  itemId: number;
  expenseDate: string;
  category: string;
  description: string;
  checkNo?: string;
  cash?: number;
  cheque?: number;
  quantity: number;
  rate: number;
  userId: number;
};

// GET /api/v1/expenses?startDate={date}&endDate={date}
export async function getExpenses(
  startDate?: string,
  endDate?: string
): Promise<ExpenseDTO[]> {
  try {
    const params: Record<string, string> = {};

    if (startDate) {
      params.startDate = startDate;
    }
    if (endDate) {
      params.endDate = endDate;
    }

    const resp = await api.get<ExpenseDTO[]>('/api/v1/expenses', { params });
    return resp.data || [];
  } catch (error: any) {
    console.error('Error fetching expenses:', error);
    throw error;
  }
}

// GET expenses for current user (alias for getExpenses - now they're the same)
export async function getCurrentUserExpenses(
  startDate?: string,
  endDate?: string
): Promise<ExpenseDTO[]> {
  return getExpenses(startDate, endDate);
}

// POST /api/v1/expenses
export async function createExpense(expense: ExpenseRequestDTO): Promise<ExpenseDTO> {
  try {
    // Remove userId from payload - backend will set it from JWT
    const { userId, ...expenseWithoutUserId } = expense;
    
    // Ensure all numeric values are properly formatted
    const payload = {
      ...expenseWithoutUserId,
      // Convert numbers to strings for BigDecimal fields (Spring Boot can handle both)
      cash: expense.cash != null ? expense.cash : null,
      cheque: expense.cheque != null ? expense.cheque : null,
      quantity: expense.quantity,
      rate: expense.rate,
    };
    
    console.log('Creating expense with payload:', JSON.stringify(payload, null, 2));
    
    const resp = await api.post<ExpenseDTO>('/api/v1/expenses', payload);
    return resp.data;
  } catch (error: any) {
    console.error('Error creating expense:', error);
    const errorMessage = error.response?.data || error.message || 'Failed to create expense';
    console.error('Error details:', {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
    });
    throw new Error(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
  }
}

// Helper function to group expenses by category
export function groupExpensesByCategory(expenses: ExpenseDTO[]): Record<string, ExpenseDTO[]> {
  const grouped: Record<string, ExpenseDTO[]> = {};
  expenses.forEach((expense) => {
    const category = expense.category || 'Uncategorized';
    if (!grouped[category]) {
      grouped[category] = [];
    }
    grouped[category].push(expense);
  });
  return grouped;
}

// Helper function to calculate total by category
export function calculateCategoryTotal(expenses: ExpenseDTO[]): number {
  return expenses.reduce((sum, expense) => sum + (expense.amount || 0), 0);
}

// Helper function to get unique categories
export function getUniqueCategories(expenses: ExpenseDTO[]): string[] {
  const categories = new Set<string>();
  expenses.forEach((expense) => {
    if (expense.category) {
      categories.add(expense.category);
    }
  });
  return Array.from(categories).sort();
}

// ==============================
// === EXPENSE CATEGORY TYPES ===
// ==============================
export type ExpenseCategoryDTO = {
  id?: number;
  categoryName: string;
  expenseType: string;
};

// ==============================
// === EXPENSE CATEGORY API ===
// ==============================

// POST /api/v1/expense-categories
export async function createExpenseCategory(category: ExpenseCategoryDTO): Promise<ExpenseCategoryDTO> {
  try {
    const payload = {
      categoryName: category.categoryName.trim(),
      expenseType: category.expenseType,
    };
    
    console.log('🚀 [expenseService] Starting createExpenseCategory');
    console.log('📦 [expenseService] Payload:', JSON.stringify(payload, null, 2));
    console.log('🌐 [expenseService] API base URL:', api.defaults.baseURL);
    console.log('🔗 [expenseService] Full URL will be:', `${api.defaults.baseURL}/api/v1/expense-categories`);
    
    const resp = await api.post<ExpenseCategoryDTO>('/api/v1/expense-categories', payload);
    
    console.log('✅ [expenseService] Response received:', {
      status: resp.status,
      statusText: resp.statusText,
      data: resp.data,
    });
    
    return resp.data;
  } catch (error: any) {
    console.error('❌ [expenseService] Error creating expense category:', error);
    console.error('❌ [expenseService] Error type:', error.constructor.name);
    console.error('❌ [expenseService] Error details:', {
      message: error.message,
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      config: {
        url: error.config?.url,
        method: error.config?.method,
        baseURL: error.config?.baseURL,
        headers: error.config?.headers,
      },
    });
    
    const errorMessage = error.response?.data || error.message || 'Failed to create expense category';
    throw new Error(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
  }
}

// GET /api/v1/expense-categories
export async function getAllExpenseCategories(): Promise<ExpenseCategoryDTO[]> {
  try {
    const resp = await api.get<ExpenseCategoryDTO[]>('/api/v1/expense-categories');
    return resp.data || [];
  } catch (error: any) {
    console.error('Error fetching expense categories:', error);
    throw error;
  }
}

// GET /api/v1/expense-categories/type/{expenseType}
export async function getExpenseCategoriesByType(expenseType: string): Promise<ExpenseCategoryDTO[]> {
  try {
    const resp = await api.get<ExpenseCategoryDTO[]>(`/api/v1/expense-categories/type/${encodeURIComponent(expenseType)}`);
    return resp.data || [];
  } catch (error: any) {
    console.error('Error fetching expense categories by type:', error);
    throw error;
  }
}

// ==============================
// === EXPENSE ITEM TYPES ===
// ==============================
export type ExpenseItemDTO = {
  id?: number;
  itemName: string;
};

// ==============================
// === EXPENSE ITEM API ===
// ==============================

// POST /api/v1/expense-items
export async function createExpenseItem(item: ExpenseItemDTO): Promise<ExpenseItemDTO> {
  try {
    const payload = {
      itemName: item.itemName.trim(),
    };
    
    console.log('🚀 [expenseService] Creating expense item with payload:', JSON.stringify(payload, null, 2));
    
    const resp = await api.post<ExpenseItemDTO>('/api/v1/expense-items', payload);
    
    console.log('✅ [expenseService] Expense item created:', resp.data);
    return resp.data;
  } catch (error: any) {
    console.error('❌ [expenseService] Error creating expense item:', error);
    const errorMessage = error.response?.data || error.message || 'Failed to create expense item';
    throw new Error(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
  }
}

// GET /api/v1/expense-items
export async function getAllExpenseItems(): Promise<ExpenseItemDTO[]> {
  try {
    const resp = await api.get<ExpenseItemDTO[]>('/api/v1/expense-items');
    return resp.data || [];
  } catch (error: any) {
    console.error('Error fetching expense items:', error);
    throw error;
  }
}

// GET /api/v1/expense-items/search?keyword=...
export async function searchExpenseItems(keyword: string): Promise<ExpenseItemDTO[]> {
  try {
    const resp = await api.get<ExpenseItemDTO[]>(`/api/v1/expense-items/search?keyword=${encodeURIComponent(keyword)}`);
    return resp.data || [];
  } catch (error: any) {
    console.error('Error searching expense items:', error);
    throw error;
  }
}

