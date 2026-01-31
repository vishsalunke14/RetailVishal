import { useState, useCallback } from 'react';
import { Alert, Platform } from 'react-native';
import { formatDate } from '../../app/Menu-section/CashInHand/_utils/cashUtils';

export type AdjustCashType = 'add' | 'reduce';

export const useCashAdjust = (showAlert?: (options: any) => void) => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [type, setType] = useState<AdjustCashType>('add');
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');

  const open = useCallback(() => setIsModalVisible(true), []);
  const close = useCallback(() => {
    setIsModalVisible(false);
    setAmount('');
    setDescription('');
  }, []);

  const onChangeDate = useCallback(
    (_: any, selectedDate?: Date) => {
      if (Platform.OS === 'android') {
        setShowDatePicker(false);
      }
      if (selectedDate) {
        setDate(selectedDate);
      }
    },
    [],
  );

  const submit = useCallback(() => {
    if (!amount || parseFloat(amount) <= 0) {
      if (showAlert) {
        showAlert({ type: 'error', title: 'Validation Error', message: 'Please enter a valid amount' });
      } else {
        Alert.alert('Validation Error', 'Please enter a valid amount');
      }
      return;
    }

    // TODO: Replace with API call
    close();
  }, [amount, close, showAlert]);

  return {
    state: {
      isModalVisible,
      type,
      date,
      showDatePicker,
      amount,
      description,
      formattedDate: formatDate(date),
    },
    actions: {
      open,
      close,
      setType,
      setShowDatePicker,
      setAmount,
      setDescription,
      onChangeDate,
      submit,
    },
  };
};

