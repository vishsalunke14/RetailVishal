import { useState } from 'react';

export const usePartySelector = (initialParties: string[] = []) => {
  const [parties, setParties] = useState<string[]>(initialParties);
  const [selectedParty, setSelectedParty] = useState<string>('');
  const [showModal, setShowModal] = useState(false);

  const addParty = (name: string) => {
    const trimmed = name.trim();
    if (trimmed && !parties.includes(trimmed)) {
      setParties((prev) => [...prev, trimmed]);
    }
  };

  return {
    parties,
    selectedParty,
    showModal,
    setSelectedParty,
    setShowModal,
    addParty,
  };
};

