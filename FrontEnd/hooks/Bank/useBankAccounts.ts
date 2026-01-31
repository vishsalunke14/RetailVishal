import { useState, useEffect } from 'react';

export interface BankAccount {
  id: number;
  bankName: string;
  openingBalance: number;
}

export const useBankAccounts = () => {
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBankAccounts = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        // TODO: Replace with actual API call
        // const response = await fetchBankAccountsAPI();
        // setBankAccounts(response.data);
        
        // Static data for now
        const staticAccounts: BankAccount[] = [
          {
            id: 1,
            bankName: "State Bank of India",
            openingBalance: 50000.00,
          },
        ];
        
        setBankAccounts(staticAccounts);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch bank accounts');
      } finally {
        setIsLoading(false);
      }
    };

    fetchBankAccounts();
  }, []);

  return { bankAccounts, isLoading, error, refetch: () => {} };
};

