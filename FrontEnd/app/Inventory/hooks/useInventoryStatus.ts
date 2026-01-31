import { useState, useCallback } from 'react';
import inventoryService from '../../../services/inventoryService';
import { getUserData } from '../../../utils/auth';

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  price: string;
  selected?: boolean;
}

export const useInventoryStatus = () => {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadActiveInventory = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const user = await getUserData();
      if (!user?.id) return;
      
      const inv = await inventoryService.getInventoryByUser();
      const active = (inv || []).filter((x: any) => x.isActive === true);
      const mapped: InventoryItem[] = active.map((x: any) => ({
        id: String(x.itemId),
        name: x.itemName,
        sku: x.itemCode || '',
        price: `₹ ${(x.salePrice || 0).toLocaleString('en-IN')}`,
        selected: false,
      }));
      setItems(mapped);
    } catch (e: any) {
      console.error('Failed to load active inventory', e);
      setError(e.message || 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadInactiveInventory = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const user = await getUserData();
      if (!user?.id) return;
      
      const inv = await inventoryService.getInventoryByUser();
      const inactive = (inv || []).filter((x: any) => x.isActive === false);
      const mapped: InventoryItem[] = inactive.map((x: any) => ({
        id: String(x.itemId),
        name: x.itemName,
        sku: x.itemCode || '',
        price: `₹ ${(x.salePrice || 0).toLocaleString('en-IN')}`,
        selected: false,
      }));
      setItems(mapped);
    } catch (e: any) {
      console.error('Failed to load inactive inventory', e);
      setError(e.message || 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }, []);

  const updateInventoryStatus = useCallback(async (itemIds: string[], isActive: boolean) => {
    try {
      const ok = await inventoryService.testAuth();
      if (!ok) {
        throw new Error('Session expired. Please log in again.');
      }

      for (const id of itemIds) {
        await inventoryService.updateInventoryStatus(Number(id), isActive);
      }
      return { success: true };
    } catch (e: any) {
      const status = e?.response?.status;
      if (status === 401) {
        throw new Error('Session expired. Please log in again.');
      }
      if (status === 403) {
        throw new Error('Forbidden: Your account lacks permission to change item status.');
      }
      if (status === 405) {
        throw new Error('Method not allowed. Please update the app and try again.');
      }
      throw new Error(e?.message || 'Failed to update inventory status');
    }
  }, []);

  return { items, loading, error, loadActiveInventory, loadInactiveInventory, updateInventoryStatus };
};

