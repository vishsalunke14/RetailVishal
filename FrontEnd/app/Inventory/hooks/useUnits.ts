import { useState, useEffect, useCallback } from 'react';
import inventoryService, { Unit } from '../../../services/inventoryService';

export const useUnits = () => {
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchUnits = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await inventoryService.getUnits();
      // Normalize backend shape to frontend Unit type
      const normalized: Unit[] = (res || []).map((u: any) => ({
        id: Number(u.id ?? 0),
        name: u.name ?? u.unitName ?? "",
        short_name: u.short_name ?? u.shortName ?? "",
        allow_decimal: Boolean(u.allow_decimal ?? false),
        created_at: u.created_at ?? "",
        updated_at: u.updated_at ?? "",
      }));
      setUnits(normalized);
    } catch (err: any) {
      console.error('Error fetching units:', err);
      setError(err.message || 'Failed to load units');
      setUnits([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUnits();
  }, [fetchUnits]);

  return { units, loading, error, fetchUnits };
};

