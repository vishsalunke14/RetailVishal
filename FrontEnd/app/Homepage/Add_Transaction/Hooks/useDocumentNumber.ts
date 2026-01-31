import { useState } from 'react';

interface UseDocumentNumberOptions {
  initialNumber?: string;
  initialPrefix?: string;
}

export const useDocumentNumber = ({
  initialNumber = '1',
  initialPrefix = '',
}: UseDocumentNumberOptions = {}) => {
  const [documentNo, setDocumentNo] = useState(initialNumber);
  const [prefix, setPrefix] = useState(initialPrefix);
  const [tempDocumentNo, setTempDocumentNo] = useState(initialNumber);
  const [showModal, setShowModal] = useState(false);
  const [usePrefix, setUsePrefix] = useState<'none' | 'add'>('none');
  const [showAddPrefixModal, setShowAddPrefixModal] = useState(false);
  const [prefixName, setPrefixName] = useState('');

  const openModal = () => {
    setTempDocumentNo(documentNo);
    setShowModal(true);
  };

  const saveDocumentNo = () => {
    setDocumentNo(tempDocumentNo);
    setShowModal(false);
  };

  const cancelModal = () => {
    setTempDocumentNo(documentNo);
    setShowModal(false);
  };

  const addPrefix = () => {
    if (prefixName.trim()) {
      setPrefix(prefixName.trim());
      setUsePrefix('add');
      setShowAddPrefixModal(false);
      setPrefixName('');
    }
  };

  const getDisplayNumber = () => {
    if (usePrefix === 'add' && prefix) {
      return `${prefix}-${documentNo}`;
    }
    return documentNo;
  };

  return {
    documentNo,
    setDocumentNo,
    prefix,
    setPrefix,
    tempDocumentNo,
    setTempDocumentNo,
    showModal,
    setShowModal,
    usePrefix,
    setUsePrefix,
    showAddPrefixModal,
    setShowAddPrefixModal,
    prefixName,
    setPrefixName,
    openModal,
    saveDocumentNo,
    cancelModal,
    addPrefix,
    getDisplayNumber,
  };
};

