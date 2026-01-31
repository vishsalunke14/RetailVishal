import { useState, useCallback } from 'react';

export const useModal = (initialState = false) => {
  const [visible, setVisible] = useState(initialState);

  const open = useCallback(() => setVisible(true), []);
  const close = useCallback(() => setVisible(false), []);
  const toggle = useCallback(() => setVisible(prev => !prev), []);

  return { visible, setVisible, open, close, toggle };
};

