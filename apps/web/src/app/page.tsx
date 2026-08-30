'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/store/auth';

export default function Home() {
  const router = useRouter();
  useEffect(() => {
    const t = setTimeout(() => {
      router.replace(useAuth.getState().accessToken ? '/dashboard' : '/login');
    }, 50);
    return () => clearTimeout(t);
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Redirigiendo…</div>
  );
}
