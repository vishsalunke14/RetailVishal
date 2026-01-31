import { useState } from 'react';
import { Platform } from 'react-native';

interface UseTransactionDateOptions {
  initialDate?: Date | string;
}

export const useTransactionDate = ({ initialDate }: UseTransactionDateOptions = {}) => {
  const formatDate = (date: Date): string => {
    const dd = date.getDate().toString().padStart(2, '0');
    const mm = (date.getMonth() + 1).toString().padStart(2, '0');
    const yyyy = date.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  const formatDateForApi = (date: Date): string => {
    const dd = date.getDate().toString().padStart(2, '0');
    const mm = (date.getMonth() + 1).toString().padStart(2, '0');
    const yyyy = date.getFullYear();
    return `${yyyy}-${mm}-${dd}`;
  };

  const getInitialDate = (): Date => {
    if (initialDate instanceof Date) return initialDate;
    if (typeof initialDate === 'string') {
      const parsed = new Date(initialDate);
      return isNaN(parsed.getTime()) ? new Date() : parsed;
    }
    return new Date();
  };

  const [date, setDate] = useState<string>(formatDate(getInitialDate()));
  const [selectedDateObj, setSelectedDateObj] = useState<Date>(getInitialDate());
  const [showPicker, setShowPicker] = useState(false);

  const handleDateChange = (event: any, picked?: Date) => {
    if (Platform.OS === 'android') setShowPicker(false);
    if (event.type === 'dismissed' || !picked) return;

    setSelectedDateObj(picked);
    setDate(formatDate(picked));
  };

  const openPicker = () => setShowPicker(true);

  return {
    date,
    setDate,
    selectedDateObj,
    setSelectedDateObj,
    showPicker,
    setShowPicker,
    handleDateChange,
    openPicker,
    formatDateForApi: () => formatDateForApi(selectedDateObj),
    formatDateForDisplay: () => date,
  };
};

