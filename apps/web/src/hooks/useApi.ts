'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, errorMessage } from '@/lib/api';

/** GET simple con estado de carga/error y `reload`. */
export function useApi<T>(path: string | null, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(!!path);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    setError(null);
    try {
      setData(await api.get(path.replace(/^\//, '')).json<T>());
    } catch (e) {
      setError(await errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, ...deps]);

  return { data, loading, error, reload, setData };
}

/** Envuelve una mutación con manejo de error y bandera `busy`. */
export function useMutation() {
  const [busy, setBusy] = useState(false);
  const run = useCallback(
    async <R,>(fn: () => Promise<R>): Promise<{ ok: true; data: R } | { ok: false; error: string }> => {
      setBusy(true);
      try {
        return { ok: true, data: await fn() };
      } catch (e) {
        return { ok: false, error: await errorMessage(e) };
      } finally {
        setBusy(false);
      }
    },
    [],
  );
  return { busy, run };
}
