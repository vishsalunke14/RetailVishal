import { useState, useCallback } from 'react';
import inventoryService from '../../../services/inventoryService';
import { getUserData } from '../../../utils/auth';
import type { Item } from './types';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';

export const useInventoryData = () => {
  const { showAlert } = useAppAlert();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [itemsData, userDataForInventory] = await Promise.all([
        inventoryService.getItems(),
        getUserData()
      ]);
      
      let inventoryMap = new Map<number, number>();
      if (userDataForInventory?.id) {
        try {
          const inventoryData = await inventoryService.getInventoryByUser();
          
          inventoryData.forEach((inv: any) => {
            if (inv.itemId !== undefined && inv.currentStock !== undefined) {
              inventoryMap.set(inv.itemId, inv.currentStock);
            }
          });
        } catch (inventoryError: any) {
          // Continue without inventory data
        }
      }
      
      const itemsWithStock = itemsData.map((item: Item) => ({
        ...item,
        currentStock: inventoryMap.get(item.id || 0) !== undefined 
          ? inventoryMap.get(item.id || 0) 
          : item.currentStock
      }));
      
      setItems(itemsWithStock);
    } catch (error: any) {
      console.error('Error fetching items:', error);
      setError('Failed to load items');
      showAlert({
        type: 'error',
        title: 'Error',
        message: `Failed to load items: ${error.message || 'Unknown error'}`,
      });
    } finally {
      setLoading(false);
    }
  }, [showAlert]);

  return {
    items,
    loading,
    error,
    fetchItems,
  };
};

