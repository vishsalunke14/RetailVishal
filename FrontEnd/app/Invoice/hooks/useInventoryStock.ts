import { useState, useEffect, useCallback } from 'react';
import inventoryService from '../../../services/inventoryService';

export const useInventoryStock = (userId: number | null) => {
  const [inventoryStockByItemId, setInventoryStockByItemId] = useState<Record<number, number>>({});
  const [inventoryStockByName, setInventoryStockByName] = useState<Record<string, number>>({});

  const fetchInventory = useCallback(async () => {
    if (!userId) return;

    try {
      const records = await inventoryService.getInventoryByUser();
      const byId: Record<number, number> = {};
      const byName: Record<string, number> = {};

      (records || []).forEach((inv: any) => {
        const itemId = inv?.itemId ?? inv?.item_id ?? inv?.item?.id ?? null;
        const name = inv?.itemName ?? inv?.item_name ?? inv?.item?.name ?? "";
        const stock = inv?.currentStock ?? inv?.current_stock ?? 0;

        if (typeof itemId === "number") {
          byId[itemId] = stock ?? 0;
        }
        if (typeof name === "string" && name.trim()) {
          byName[name.trim().toLowerCase()] = stock ?? 0;
        }
      });

      setInventoryStockByItemId(byId);
      setInventoryStockByName(byName);
    } catch (error: any) {
      console.error("[useInventoryStock] Failed to load inventory", error?.response?.data || error);
    }
  }, [userId]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  const getAvailableStock = useCallback((itemId: number | null, itemName: string): number | undefined => {
    if (itemId != null && inventoryStockByItemId[itemId] !== undefined) {
      return inventoryStockByItemId[itemId];
    }
    const key = (itemName || "").trim().toLowerCase();
    if (key && inventoryStockByName[key] !== undefined) {
      return inventoryStockByName[key];
    }
    return undefined;
  }, [inventoryStockByItemId, inventoryStockByName]);

  const reduceLocalStock = useCallback((itemId: number | null, itemName: string, qty: number) => {
    if (qty <= 0) return;
    
    if (itemId != null && inventoryStockByItemId[itemId] !== undefined) {
      setInventoryStockByItemId((prev) => ({
        ...prev,
        [itemId]: Math.max(0, (prev[itemId] ?? 0) - qty),
      }));
      return;
    }
    const key = (itemName || "").trim().toLowerCase();
    if (key && inventoryStockByName[key] !== undefined) {
      setInventoryStockByName((prev) => ({
        ...prev,
        [key]: Math.max(0, (prev[key] ?? 0) - qty),
      }));
    }
  }, [inventoryStockByItemId, inventoryStockByName]);

  return { getAvailableStock, reduceLocalStock, fetchInventory };
};

