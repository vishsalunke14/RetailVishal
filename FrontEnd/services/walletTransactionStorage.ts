import AsyncStorage from '@react-native-async-storage/async-storage';

const WALLET_TRANSACTIONS_KEY = 'wallet_transactions';

export interface WalletTransaction {
  id: string;
  type: "top-up" | "sale" | "payment";
  description: string;
  subDescription?: string;
  date: string;
  amount: number;
  source: "wallet" | "bank" | "cash";
  isAutopay?: boolean;
  userId: string;
}

// Save wallet transaction
export const saveWalletTransaction = async (transaction: WalletTransaction) => {
  try {
    const existingTransactions = await getWalletTransactions();
    const updatedTransactions = [transaction, ...existingTransactions]; // Add new transaction at the beginning
    await AsyncStorage.setItem(WALLET_TRANSACTIONS_KEY, JSON.stringify(updatedTransactions));
    return true;
  } catch (error) {
    console.error('Error saving wallet transaction:', error);
    return false;
  }
};

// Get all wallet transactions
export const getWalletTransactions = async (): Promise<WalletTransaction[]> => {
  try {
    const transactionsJson = await AsyncStorage.getItem(WALLET_TRANSACTIONS_KEY);
    return transactionsJson ? JSON.parse(transactionsJson) : [];
  } catch (error) {
    console.error('Error getting wallet transactions:', error);
    return [];
  }
};

// Get wallet transactions for a specific user
export const getWalletTransactionsByUser = async (userId: string): Promise<WalletTransaction[]> => {
  try {
    const allTransactions = await getWalletTransactions();
    return allTransactions.filter(transaction => transaction.userId === userId);
  } catch (error) {
    console.error('Error getting wallet transactions by user:', error);
    return [];
  }
};

// Clear all wallet transactions (for testing)
export const clearWalletTransactions = async () => {
  try {
    await AsyncStorage.removeItem(WALLET_TRANSACTIONS_KEY);
    return true;
  } catch (error) {
    console.error('Error clearing wallet transactions:', error);
    return false;
  }
};

