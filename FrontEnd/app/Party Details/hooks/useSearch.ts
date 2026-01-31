import { useState, useMemo, useCallback } from 'react';

export const useSearch = <T,>(
  data: T[],
  searchFn: (item: T, query: string) => boolean,
  initialQuery = ''
) => {
  const [query, setQuery] = useState(initialQuery);

  const filtered = useMemo(() => {
    if (!query.trim()) return data;
    return data.filter(item => searchFn(item, query.toLowerCase()));
  }, [data, query, searchFn]);

  const clear = useCallback(() => setQuery(''), []);

  return { query, setQuery, filtered, clear };
};

