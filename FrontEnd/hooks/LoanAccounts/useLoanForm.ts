import { useState, useCallback, useMemo } from 'react';
import { Alert, Platform } from 'react-native';
import { formatDate } from '../../app/Menu-section/LoanAccounts/_utils/loanUtils';

export const useLoanForm = (showAlert?: (options: any) => void) => {
  const [accountName, setAccountName] = useState('');
  const [accountNo, setAccountNo] = useState('');
  const [lender, setLender] = useState('');
  const [selectedBankId, setSelectedBankId] = useState<number | null>(null);
  const [description, setDescription] = useState('');
  const [openingBalance, setOpeningBalance] = useState('');
  const [openingDate, setOpeningDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [cash, setCash] = useState('');
  const [interest, setInterest] = useState('');
  const [duration, setDuration] = useState('');
  const [processingFee, setProcessingFee] = useState('');

  const formattedDate = useMemo(() => formatDate(openingDate), [openingDate]);

  const onChangeDate = useCallback(
    (_: any, date?: Date) => {
      if (Platform.OS === 'android') setShowDatePicker(false);
      if (date) setOpeningDate(date);
    },
    [],
  );

  const validate = useCallback(() => {
    if (!accountName.trim()) {
      if (showAlert) {
        showAlert({ type: 'error', title: 'Validation Error', message: 'Account Name is required.' });
      } else {
        Alert.alert('Validation Error', 'Account Name is required.');
      }
      return false;
    }
    if (!accountNo.trim()) {
      if (showAlert) {
        showAlert({ type: 'error', title: 'Validation Error', message: 'Account Number is required.' });
      } else {
        Alert.alert('Validation Error', 'Account Number is required.');
      }
      return false;
    }
    return true;
  }, [accountName, accountNo, showAlert]);

  const buildPayload = useCallback(() => {
    return {
      accountName,
      accountNo,
      lender,
      bankId: selectedBankId,
      description,
      openingBalance,
      openingDate,
      cash,
      interest,
      duration,
      processingFee,
    };
  }, [
    accountName,
    accountNo,
    lender,
    selectedBankId,
    description,
    openingBalance,
    openingDate,
    cash,
    interest,
    duration,
    processingFee,
  ]);

  return {
    state: {
      accountName,
      accountNo,
      lender,
      selectedBankId,
      description,
      openingBalance,
      openingDate,
      showDatePicker,
      cash,
      interest,
      duration,
      processingFee,
      formattedDate,
    },
    actions: {
      setAccountName,
      setAccountNo,
      setLender,
      setSelectedBankId,
      setDescription,
      setOpeningBalance,
      setOpeningDate,
      setShowDatePicker,
      setCash,
      setInterest,
      setDuration,
      setProcessingFee,
      onChangeDate,
      validate,
      buildPayload,
    },
  };
};

