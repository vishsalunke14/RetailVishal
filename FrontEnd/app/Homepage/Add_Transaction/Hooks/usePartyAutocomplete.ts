import { useState, useEffect, useRef } from 'react';
import { getCustomers, getSuppliers } from '@/services/customerSupplierService';

export type PartyType = 'customer' | 'supplier' | 'both';

export interface Party {
  id: number;
  name: string;
  phone?: string;
  email?: string;
  balance?: number;
  openingBalance?: number;
  type?: 'customer' | 'supplier';
}

interface UsePartyAutocompleteOptions {
  partyType?: PartyType;
  userId: number | null;
  debounceMs?: number;
}

export const usePartyAutocomplete = ({
  partyType = 'both',
  userId,
  debounceMs = 300,
}: UsePartyAutocompleteOptions) => {
  const [partyName, setPartyName] = useState('');
  const [selectedPartyId, setSelectedPartyId] = useState<number | null>(null);
  const [suggestions, setSuggestions] = useState<Party[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [partyBalance, setPartyBalance] = useState<number | null>(null);
  const suppressNextFetchRef = useRef(false);

  useEffect(() => {
    if (suppressNextFetchRef.current) {
      suppressNextFetchRef.current = false;
      return;
    }

    const term = (partyName || '').trim();

    if (!term || term.length < 1) {
      setSuggestions([]);
      setShowSuggestions(false);
      setPartyBalance(null);
      return;
    }

    if (!userId) return;

    const searchTimeout = setTimeout(async () => {
      setIsLoading(true);
      try {
        const searchTermLower = term.toLowerCase();
        let filtered: Party[] = [];

        if (partyType === 'customer' || partyType === 'both') {
          const customers = await getCustomers().catch(() => []);
          const customerList = Array.isArray(customers) ? customers : [];
          filtered.push(
            ...customerList
              .filter((customer: any) =>
                customer.name?.toLowerCase().includes(searchTermLower)
              )
              .map((customer: any) => ({
                id: customer.id,
                name: customer.name,
                phone: customer.phone,
                email: customer.email,
                balance: customer.balance,
                type: 'customer' as const,
              }))
          );
        }

        if (partyType === 'supplier' || partyType === 'both') {
          const suppliers = await getSuppliers().catch(() => []);
          const supplierList = Array.isArray(suppliers) ? suppliers : [];
          filtered.push(
            ...supplierList
              .filter((supplier: any) =>
                supplier.name?.toLowerCase().includes(searchTermLower)
              )
              .map((supplier: any) => ({
                id: supplier.id,
                name: supplier.name,
                phone: supplier.phone,
                email: supplier.email,
                balance: supplier.openingBalance,
                openingBalance: supplier.openingBalance,
                type: 'supplier' as const,
              }))
          );
        }

        const sorted = filtered.sort((a, b) => a.name.localeCompare(b.name));
        setSuggestions(sorted);
        setShowSuggestions(sorted.length > 0);
      } catch (error) {
        console.error('Error searching parties:', error);
        setSuggestions([]);
        setShowSuggestions(false);
      } finally {
        setIsLoading(false);
      }
    }, debounceMs);

    return () => clearTimeout(searchTimeout);
  }, [partyName, userId, partyType, debounceMs]);

  const selectParty = (party: Party) => {
    suppressNextFetchRef.current = true;
    setPartyName(party.name);
    setSelectedPartyId(party.id);
    setPartyBalance(party.balance ?? party.openingBalance ?? null);
    setShowSuggestions(false);
    setSuggestions([]);
  };

  const reset = () => {
    setPartyName('');
    setSelectedPartyId(null);
    setPartyBalance(null);
    setSuggestions([]);
    setShowSuggestions(false);
  };

  return {
    partyName,
    setPartyName,
    selectedPartyId,
    setSelectedPartyId,
    suggestions,
    showSuggestions,
    isLoading,
    partyBalance,
    selectParty,
    reset,
  };
};

