import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { router } from 'expo-router';
import api from '../../services/api';
import { formatDate } from '../../app/Menu-section/CashInHand/_utils/cashUtils';

export type TransferType = 'deposit' | 'withdraw';

export interface BankAccount {
  id: number;
  bankName: string;
}

export const useBankTransfer = (showAlert?: (options: any) => void) => {
  const [transferType, setTransferType] = useState<TransferType>('deposit');
  const [transferDate, setTransferDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedBankId, setSelectedBankId] = useState<number | null>(null);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [showBankDropdown, setShowBankDropdown] = useState(false);

  useEffect(() => {
    const fetchBanks = async () => {
      try {
        const response = await api.get('/api/v1/accounting/banks');
        setBankAccounts(response.data || []);
      } catch (error) {
        console.error('Error fetching banks:', error);
      }
    };
    fetchBanks();
  }, []);

  const formattedDate = useMemo(() => formatDate(transferDate), [transferDate]);

  const onChangeDate = useCallback(
    (_: any, selectedDate?: Date) => {
      if (Platform.OS === 'android') {
        setShowDatePicker(false);
      }
      if (selectedDate) {
        setTransferDate(selectedDate);
      }
    },
    [],
  );

  const validate = useCallback(() => {
    if (!selectedBankId) {
      if (showAlert) {
        showAlert({ type: 'error', title: 'Validation Error', message: 'Please select a bank account' });
      } else {
        Alert.alert('Validation Error', 'Please select a bank account');
      }
      return false;
    }
    if (!amount || parseFloat(amount) <= 0) {
      if (showAlert) {
        showAlert({ type: 'error', title: 'Validation Error', message: 'Please enter a valid amount' });
      } else {
        Alert.alert('Validation Error', 'Please enter a valid amount');
      }
      return false;
    }
    return true;
  }, [amount, selectedBankId, showAlert]);

  const submit = useCallback(() => {
    if (!validate()) return;
    // TODO: Add API call here
    router.back();
  }, [validate]);

  return {
    state: {
      transferType,
      transferDate,
      showDatePicker,
      selectedBankId,
      amount,
      description,
      bankAccounts,
      showBankDropdown,
      formattedDate,
    },
    actions: {
      setTransferType,
      setShowDatePicker,
      setSelectedBankId,
      setAmount,
      setDescription,
      setShowBankDropdown,
      onChangeDate,
      submit,
    },
  };
};

