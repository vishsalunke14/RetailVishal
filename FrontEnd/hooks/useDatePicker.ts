import { useState } from 'react';
import { Platform } from 'react-native';

export const useDatePicker = (initialDate?: string) => {
  const formatDate = (date: Date): string => {
    const dd = date.getDate().toString().padStart(2, '0');
    const mm = (date.getMonth() + 1).toString().padStart(2, '0');
    const yyyy = date.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  const [date, setDate] = useState(initialDate || formatDate(new Date()));
  const [showPicker, setShowPicker] = useState(false);
  const [selectedDateObj, setSelectedDateObj] = useState(new Date());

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
    showPicker,
    selectedDateObj,
    handleDateChange,
    openPicker,
    setShowPicker,
  };
};

