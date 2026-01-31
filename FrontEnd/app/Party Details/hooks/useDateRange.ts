import { useState, useCallback, useMemo } from 'react';

export const useDateRange = (initialStart?: Date, initialEnd?: Date) => {
  const getToday = () => new Date();
  const getMonthStart = () => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  };
  const getMonthEnd = () => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + 1, 0);
  };

  const [startDate, setStartDate] = useState<Date>(initialStart || getMonthStart());
  const [endDate, setEndDate] = useState<Date>(initialEnd || getMonthEnd());

  const setThisMonth = useCallback(() => {
    setStartDate(getMonthStart());
    setEndDate(getMonthEnd());
  }, []);

  const setThisYear = useCallback(() => {
    const now = new Date();
    setStartDate(new Date(now.getFullYear(), 0, 1));
    setEndDate(new Date(now.getFullYear(), 11, 31));
  }, []);

  const formattedStart = useMemo(() => formatDate(startDate), [startDate]);
  const formattedEnd = useMemo(() => formatDate(endDate), [endDate]);
  const startDateISO = useMemo(() => formatDateISO(startDate), [startDate]);
  const endDateISO = useMemo(() => formatDateISO(endDate), [endDate]);

  return {
    startDate,
    endDate,
    setStartDate,
    setEndDate,
    setThisMonth,
    setThisYear,
    formattedStart,
    formattedEnd,
    startDateISO,
    endDateISO,
  };
};

const formatDate = (date: Date): string => {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

const formatDateISO = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

