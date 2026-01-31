import { useCallback, useState } from 'react';
import { getBusinessWallet, getCreditWallet, getNewWalletBalance, type BusinessWalletDTO } from '../../../services/walletService';

export const useWallets = () => {
  const [businessWalletBalance, setBusinessWalletBalance] = useState<number>(0);
  const [businessWalletTotalSales, setBusinessWalletTotalSales] = useState<number>(0);
  const [creditWalletBalance, setCreditWalletBalance] = useState<number>(0);

  const loadWallets = useCallback(async () => {
    try {
      const walletResponse = await getBusinessWallet();
      const wallet: BusinessWalletDTO = 'wallet' in walletResponse ? walletResponse.wallet! : (walletResponse as BusinessWalletDTO);
      setBusinessWalletBalance(wallet.currentBalance || 0);
      setBusinessWalletTotalSales(wallet.amount || 0);

      // Attempt to load balance from the new endpoint
      try {
        const newBalance = await getNewWalletBalance();
        console.log('Got new wallet balance:', newBalance);
        if (newBalance !== undefined && newBalance !== null) {
          setBusinessWalletBalance(newBalance);
        }
      } catch (err) {
        console.warn('Failed to fetch balance from /wallet/balance, keeping original:', err);
      }
    } catch (error) {
      console.error('Error loading business wallet:', error);
      setBusinessWalletBalance(0);
      setBusinessWalletTotalSales(0);
    }

    try {
      const creditWallet = await getCreditWallet();
      setCreditWalletBalance(creditWallet.currentBalance || 0);
    } catch (error: any) {
      if (error?.response?.status === 403 || error?.response?.status === 401) {
        setCreditWalletBalance(0);
      } else {
        console.error('Error loading credit wallet:', error);
        setCreditWalletBalance(0);
      }
    }
  }, []);

  return {
    businessWalletBalance,
    businessWalletTotalSales,
    creditWalletBalance,
    loadWallets,
  };
};
