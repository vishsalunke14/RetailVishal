import { useMemo } from 'react';
import { formatAmount } from '../../app/Menu-section/CashInHand/_utils/cashUtils';

export type TransactionType = 'credit' | 'debit';

export interface Transaction {
  id: string;
  description: string;
  date: string;
  amount: number;
  type: TransactionType;
}

export const useTransactions = () => {
  const currentBalance = 1013.0;

  const transactions: Transaction[] = useMemo(
    () => [
      {
        id: '1',
        description: 'Loan Received (Sbi)',
        date: '24 Nov 2025',
        amount: 1000.0,
        type: 'credit',
      },
    ],
    [],
  );

  const formattedBalance = formatAmount(currentBalance);

  return {
    currentBalance,
    formattedBalance,
    transactions,
  };
};

