import { useEffect, useState, useCallback, useRef } from 'react';
import { fetchEvents } from '../services/api';

export default function useEvents(filters) {
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const reqRef = useRef(0);

  const load = useCallback(async () => {
    const reqId = ++reqRef.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fetchEvents(filters);
      if (reqId === reqRef.current) {
        setData(res);
      }
    } catch (err) {
      if (reqId === reqRef.current) {
        setError(err.response?.data?.error || err.message || 'Network error');
      }
    } finally {
      if (reqId === reqRef.current) setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  return { ...data, loading, error, reload: load };
}
