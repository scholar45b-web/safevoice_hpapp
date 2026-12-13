import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { onDataChanged } from '@/db/events';

/** Load data from SQLite; reloads when the screen regains focus and whenever local data changes. */
export function useQuery<T>(load: () => Promise<T>, deps: unknown[] = []): { data: T | undefined; reload: () => void; loading: boolean } {
  const [data, setData] = useState<T>();
  const [loading, setLoading] = useState(true);
  const loadRef = useRef(load);
  loadRef.current = load;

  const reload = useCallback(() => {
    let cancelled = false;
    loadRef
      .current()
      .then((d) => !cancelled && setData(d))
      .catch((e) => console.warn('Query failed', e))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useFocusEffect(reload);
  useEffect(() => onDataChanged(() => void reload()), [reload]);
  return { data, reload, loading };
}
