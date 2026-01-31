import { useEffect, useMemo, useState, useCallback } from 'react';
import { Platform } from 'react-native';
import { getCurrentUserExpenses, getUniqueCategories, type ExpenseDTO } from '../../services/expenseService';

export const useExpensesList = () => {
  const [loading, setLoading] = useState(true);
  const [allExpenses, setAllExpenses] = useState<ExpenseDTO[]>([]);
  const [filteredExpenses, setFilteredExpenses] = useState<ExpenseDTO[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);

  const loadExpenses = useCallback(async () => {
    try {
      setLoading(true);
      const expensesData = await getCurrentUserExpenses();
      const sortedExpenses = expensesData.sort((a, b) => {
        const dateA = new Date(a.expenseDate).getTime();
        const dateB = new Date(b.expenseDate).getTime();
        return dateB - dateA;
      });
      setAllExpenses(sortedExpenses);
      setFilteredExpenses(sortedExpenses);
    } catch (error) {
      console.error('Error loading expenses:', error);
      setAllExpenses([]);
      setFilteredExpenses([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  const categories = useMemo(() => getUniqueCategories(allExpenses), [allExpenses]);

  useEffect(() => {
    let filtered = [...allExpenses];

    if (selectedCategory) {
      filtered = filtered.filter((exp) => exp.category === selectedCategory);
    }

    if (startDate) {
      filtered = filtered.filter((exp) => {
        const expDate = new Date(exp.expenseDate);
        expDate.setHours(0, 0, 0, 0);
        return expDate >= startDate;
      });
    }

    if (endDate) {
      filtered = filtered.filter((exp) => {
        const expDate = new Date(exp.expenseDate);
        expDate.setHours(23, 59, 59, 999);
        return expDate <= endDate;
      });
    }

    setFilteredExpenses(filtered);
  }, [allExpenses, selectedCategory, startDate, endDate]);

  const handleStartDateChange = (_: any, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowStartDatePicker(false);
    }
    if (date) {
      setStartDate(date);
      if (Platform.OS === 'ios') {
        setShowStartDatePicker(false);
      }
    }
  };

  const handleEndDateChange = (_: any, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowEndDatePicker(false);
    }
    if (date) {
      setEndDate(date);
      if (Platform.OS === 'ios') {
        setShowEndDatePicker(false);
      }
    }
  };

  const clearFilters = () => {
    setSelectedCategory(null);
    setStartDate(null);
    setEndDate(null);
  };

  const hasActiveFilters = selectedCategory || startDate || endDate;
  const totalAmount = filteredExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);

  return {
    state: {
      loading,
      allExpenses,
      filteredExpenses,
      selectedCategory,
      startDate,
      endDate,
      showCategoryModal,
      showStartDatePicker,
      showEndDatePicker,
      categories,
      hasActiveFilters,
      totalAmount,
    },
    actions: {
      loadExpenses,
      setSelectedCategory,
      setStartDate,
      setEndDate,
      setShowCategoryModal,
      setShowStartDatePicker,
      setShowEndDatePicker,
      handleStartDateChange,
      handleEndDateChange,
      clearFilters,
    },
  };
};

