import { useEffect, useState } from 'react';
import api from '../../../../services/api';

export interface BankAccount {
  id: number;
  bankName: string;
}

export const useBankAccounts = () => {
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchBanks = async () => {
      try {
        setIsLoading(true);
        const response = await api.get('/api/v1/accounting/banks');
        setBankAccounts(response.data || []);
      } catch (error) {
        console.error('Error fetching banks:', error);
        setBankAccounts([]);
      } finally {
        setIsLoading(false);
      }
    };
    fetchBanks();
  }, []);

  return { bankAccounts, isLoading };
};

