// src/hooks/useFetch.js

import { useState, useEffect, useCallback, useRef } from 'react';

// With initialData the page shows that straight away and updates it quietly
function useFetch(fetchFn, dependencies = [], initialData = null) {
  const isQuiet = useRef(initialData !== null);
  const [data, setData] = useState(initialData);
  const [isLoading, setIsLoading] = useState(initialData === null);
  const [error, setError] = useState(null);

  const execute = useCallback(async () => {
    try {
      setIsLoading(!isQuiet.current);
      setError(null);
      const result = await fetchFn();
      setData(result);
    } catch (err) {
      if (!isQuiet.current) setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, dependencies);

  useEffect(() => {
    execute();
  }, [execute]);

  return { data, isLoading, error, refetch: execute };
}

export default useFetch;