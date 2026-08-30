'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/store/auth';
import type { SessionUser } from '@/lib/types';

/** Protege el árbol del dashboard: exige sesión y carga el perfil (roles/permisos). */
export function SessionGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { accessToken, user, setUser, clear } = useAuth();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!accessToken) {
        router.replace('/login');
        return;
      }
      try {
        const me = await api.get('auth/me').json<SessionUser>();
        if (alive) {
          setUser(me);
          setChecked(true);
        }
      } catch {
        clear();
        router.replace('/login');
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!checked || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Cargando sesión…
      </div>
    );
  }
  return <>{children}</>;
}
