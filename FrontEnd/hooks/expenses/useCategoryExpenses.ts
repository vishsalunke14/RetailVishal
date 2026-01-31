import { useEffect, useState, useMemo } from 'react';
import { getCurrentUserExpenses, type ExpenseDTO } from '../../services/expenseService';
import { formatDate } from '../../app/Menu-section/expenses/_utils/expenseUtils';

export interface CategoryExpense {
  id: string;
  title: string;
  date: string;
  amount: number;
}

export const useCategoryExpenses = (category: string) => {
  const [expenses, setExpenses] = useState<CategoryExpense[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadExpenses = async () => {
      try {
        setLoading(true);
        const allExpenses: ExpenseDTO[] = await getCurrentUserExpenses();
        const categoryExpenses = allExpenses
          .filter((exp) => exp.category === category)
          .map((exp) => ({
            id: exp.expenseNo,
            title: exp.description || 'Expense',
            date: formatDate(exp.expenseDate),
            amount: exp.amount || 0,
          }));
        setExpenses(categoryExpenses);
      } catch (error) {
        console.error('Error loading expenses:', error);
        setExpenses([]);
      } finally {
        setLoading(false);
      }
    };

    loadExpenses();
  }, [category]);

  const total = useMemo(() => expenses.reduce((sum, e) => sum + e.amount, 0), [expenses]);

  return { expenses, loading, total };
};

