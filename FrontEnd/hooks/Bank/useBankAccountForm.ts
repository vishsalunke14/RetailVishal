import { useState, useCallback } from 'react';
import { Alert } from 'react-native';

export interface BankAccountFormData {
  bankDisplayName: string;
  openingBalance: string;
  asOnDate: Date;
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  branchName: string;
}

export const useBankAccountForm = (initialBankName?: string, showAlert?: (options: any) => void) => {
  const [formData, setFormData] = useState<BankAccountFormData>({
    bankDisplayName: initialBankName || '',
    openingBalance: '',
    asOnDate: new Date(),
    accountHolderName: '',
    accountNumber: '',
    ifscCode: '',
    branchName: '',
  });

  const [showDatePicker, setShowDatePicker] = useState(false);

  const updateField = useCallback((field: keyof BankAccountFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  }, []);

  const validateForm = useCallback((): boolean => {
    if (!formData.accountNumber.trim()) {
      if (showAlert) {
        showAlert({ type: 'error', title: 'Validation Error', message: 'Account Number is required.' });
      } else {
        Alert.alert("Validation Error", "Account Number is required.");
      }
      return false;
    }

    if (!formData.bankDisplayName.trim()) {
      if (showAlert) {
        showAlert({ type: 'error', title: 'Validation Error', message: 'Bank Name/Account Display Name is required.' });
      } else {
        Alert.alert("Validation Error", "Bank Name/Account Display Name is required.");
      }
      return false;
    }

    return true;
  }, [formData, showAlert]);

  const resetForm = useCallback(() => {
    setFormData({
      bankDisplayName: initialBankName || '',
      openingBalance: '',
      asOnDate: new Date(),
      accountHolderName: '',
      accountNumber: '',
      ifscCode: '',
      branchName: '',
    });
  }, [initialBankName]);

  return {
    formData,
    showDatePicker,
    setShowDatePicker,
    updateField,
    validateForm,
    resetForm,
  };
};

