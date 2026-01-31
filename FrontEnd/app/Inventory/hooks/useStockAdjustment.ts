import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import inventoryService from '../../../services/inventoryService';
import { getUserData } from '../../../utils/auth';

export type AdjustmentType = 'Add' | 'Reduce';

export const useStockAdjustment = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const adjustStock = useCallback(async (
    itemId: string | number,
    quantity: number,
    adjustmentType: AdjustmentType
  ) => {
    try {
      setLoading(true);
      setError(null);

      if (!itemId) {
        throw new Error('Missing item reference to adjust stock.');
      }

      if (!quantity || quantity <= 0) {
        throw new Error('Please enter a valid quantity greater than 0.');
      }

      const user = await getUserData();
      if (!user || !user.id) {
        throw new Error('User not authenticated. Please login again.');
      }

      const payload = {
        itemId: Number(itemId),
        quantity: quantity,
        isSale: adjustmentType === 'Reduce',
        userId: Number(user.id),
      };

      await inventoryService.updateInventoryStock(payload);
      return { success: true };
    } catch (err: any) {
      console.error('❌ Adjust stock failed:', {
        status: err?.response?.status,
        statusText: err?.response?.statusText,
        data: err?.response?.data,
        message: err?.message
      });

      let message = 'Failed to adjust stock. Please try again.';
      
      const errorMessage = err?.response?.data?.message || err?.message || '';
      const errorString = JSON.stringify(err?.response?.data || {});
      
      if (errorMessage.includes('Inventory not found') || errorString.includes('Inventory not found')) {
        message = `Inventory record not found for this item. Please add this item to your inventory first before adjusting stock.`;
      } else if (err?.response?.status === 403) {
        message = 'Access denied. You may need to login again or your session may have expired. Please try logging out and back in.';
      } else if (err?.response?.status === 401) {
        message = 'Authentication failed. Please login again.';
      } else if (err?.response?.data?.message) {
        message = err.response.data.message;
      } else if (err?.message) {
        message = err.message;
      }

      setError(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  }, []);

  return { adjustStock, loading, error };
};

