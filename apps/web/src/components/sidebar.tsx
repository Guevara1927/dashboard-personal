'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import clsx from 'clsx';
import { api } from '@/lib/api';
import { useAuth } from '@/store/auth';
import { LiveClock } from './live-clock';

const NAV = [
  { href: '/dashboard', label: 'Resumen', icon: '🏠', perm: 'stats:read' },
  { href: '/dashboard/tareas', label: 'Tareas', icon: '✅', perm: 'task:read' },
  { href: '/dashboard/agenda', label: 'Agenda', icon: '📅', perm: 'agenda:read' },
  { href: '/dashboard/pomodoro', label: 'Pomodoro', icon: '⏱️', perm: 'pomodoro:read' },
  { href: '/dashboard/recursos', label: 'Recursos', icon: '📚', perm: 'resource:read' },
  { href: '/dashboard/wikiper', label: 'Wikiper', icon: '📖', perm: 'wiki:read' },
  { href: '/dashboard/areas', label: 'Áreas', icon: '🗂️', perm: 'area:read' },
  { href: '/dashboard/admin/usuarios', label: 'Usuarios', icon: '👥', perm: 'user:read' },
  { href: '/dashboard/admin/roles', label: 'Roles y permisos', icon: '🔐', perm: 'role:read' },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, refreshToken, clear, can } = useAuth();
  const [open, setOpen] = useState(false);

  const logout = async () => {
    try {
      if (refreshToken) await api.post('auth/logout', { json: { refreshToken } });
    } catch {
      /* ignore */
    }
    clear();
    router.replace('/login');
  };

  const items = NAV.filter((n) => can(n.perm));

  return (
    <>
      <button
        className="fixed left-3 top-3 z-40 rounded-lg bg-white p-2 shadow md:hidden dark:bg-slate-800"
        onClick={() => setOpen((o) => !o)}
        aria-label="Abrir menú"
      >
        ☰
      </button>

      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-slate-200 bg-white p-4 transition-transform md:translate-x-0 dark:border-slate-800 dark:bg-slate-900',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="mb-4 px-2">
          <p className="text-lg font-bold">Dashboard</p>
          <p className="text-xs text-slate-500">Trabajo · Universidad · Personal</p>
        </div>

        <LiveClock compact />

        <nav className="mt-4 flex-1 space-y-1 overflow-y-auto">
          {items.map((n) => {
            const active = pathname === n.href || (n.href !== '/dashboard' && pathname.startsWith(n.href));
            return (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className={clsx(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium',
                  active
                    ? 'bg-brand-50 text-brand-700 dark:bg-slate-800 dark:text-brand-100'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
                )}
              >
                <span aria-hidden>{n.icon}</span>
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-4 border-t border-slate-200 pt-3 text-sm dark:border-slate-800">
          <p className="font-medium">{user?.name}</p>
          <p className="mb-2 text-xs text-slate-500">{user?.roles.join(', ')}</p>
          <button onClick={logout} className="text-xs text-red-600 hover:underline">
            Cerrar sesión
          </button>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-20 bg-black/30 md:hidden" onClick={() => setOpen(false)} />}
    </>
  );
}
