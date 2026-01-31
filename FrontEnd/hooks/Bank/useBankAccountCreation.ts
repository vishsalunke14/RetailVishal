import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { BankAccountFormData } from './useBankAccountForm';

export interface CreateBankAccountPayload {
  bankDisplayName: string;
  openingBalance: number;
  asOnDate: Date;
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  branchName: string;
}

export const useBankAccountCreation = (showAlert?: (options: any) => void) => {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createBankAccount = useCallback(async (formData: BankAccountFormData) => {
    try {
      setIsSaving(true);
      setError(null);

      // TODO: Implement API call to save bank account
      // const payload: CreateBankAccountPayload = {
      //   bankDisplayName: formData.bankDisplayName,
      //   openingBalance: parseFloat(formData.openingBalance) || 0,
      //   asOnDate: formData.asOnDate,
      //   accountHolderName: formData.accountHolderName,
      //   accountNumber: formData.accountNumber,
      //   ifscCode: formData.ifscCode,
      //   branchName: formData.branchName,
      // };
      // const response = await saveBankAccount(payload);

      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Show success message and navigate to Bank Accounts List
      if (showAlert) {
        showAlert({
          type: 'success',
          title: 'Success',
          message: 'Bank account added successfully.',
          primaryLabel: 'OK',
          onPrimaryPress: () => {
            // Navigate to Bank Accounts List after alert is dismissed
            const routePath = "/Menu-section/Bank/BankAccountsList";
            
            // Try navigation with a small delay to ensure alert is fully dismissed
            setTimeout(() => {
              try {
                router.push(routePath as any);
              } catch (err) {
                // Fallback: navigate to menu
                router.push("/Menu-section/menu");
              }
            }, 200);
          },
        });
      } else {
        Alert.alert("Success", "Bank account added successfully.", [
          {
            text: "OK",
            onPress: () => {
              // Navigate to Bank Accounts List after alert is dismissed
              const routePath = "/Menu-section/Bank/BankAccountsList";
              
              // Try navigation with a small delay to ensure alert is fully dismissed
              setTimeout(() => {
                try {
                  router.push(routePath as any);
                } catch (err) {
                  // Fallback: navigate to menu
                  router.push("/Menu-section/menu");
                }
              }, 200);
            },
          },
        ]);
      }

      return { success: true };
    } catch (err: any) {
      const errorMessage = err.message || "Failed to save bank account";
      setError(errorMessage);
      if (showAlert) {
        showAlert({ type: 'error', title: 'Error', message: errorMessage });
      } else {
        Alert.alert("Error", errorMessage);
      }
      return { success: false, error: errorMessage };
    } finally {
      setIsSaving(false);
    }
  }, []);

  return { createBankAccount, isSaving, error };
};

