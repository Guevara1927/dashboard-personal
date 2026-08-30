'use client';

import Link from 'next/link';
import { useApi } from '@/hooks/useApi';
import { LiveClock } from '@/components/live-clock';
import { PageHeader, ProgressBar, StatCard } from '@/components/common';
import { EmptyState } from '@/components/ui';
import { formatDate, todayISODate } from '@/lib/time';
import type { AgendaEvent, DashboardStats } from '@/lib/types';

export default function DashboardHome() {
  const { data: stats, loading } = useApi<DashboardStats>('/stats/dashboard');
  const today = todayISODate();
  const { data: agenda } = useApi<AgendaEvent[]>(`/agenda?from=${today}&to=${addDays(today, 14)}`);

  return (
    <div className="space-y-6">
      <PageHeader title="Resumen" subtitle="Tu semana de un vistazo" />

      <LiveClock />

      {loading && <p className="text-sm text-slate-500">Cargando indicadores…</p>}

      {stats && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Pendientes" value={stats.tasks.pendientes} accent="#0ea5e9" />
            <StatCard label="En progreso" value={stats.tasks.enProgreso} accent="#f59e0b" />
            <StatCard label="En pausa" value={stats.tasks.enPausa} accent="#8b5cf6" />
            <StatCard label="Completadas" value={stats.tasks.completadas} accent="#22c55e" />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-3 font-semibold">Progreso de la semana</h2>
              <ProgressBar
                percent={stats.week.progressPercent}
                label={`${stats.week.completed} de ${stats.week.planned} tareas`}
              />
              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs text-slate-500">
                <div>
                  <p className="text-lg font-bold text-slate-800 dark:text-slate-100">{stats.week.dueThisWeek}</p>
                  con fecha esta semana
                </div>
                <div>
                  <p className="text-lg font-bold text-slate-800 dark:text-slate-100">{stats.tasks.vencidas}</p>
                  vencidas
                </div>
                <div>
                  <p className="text-lg font-bold text-slate-800 dark:text-slate-100">{stats.week.focusMinutes}m</p>
                  enfoque pomodoro
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-3 font-semibold">Tareas por área</h2>
              {stats.areas.length === 0 && <EmptyState text="Aún no has creado áreas" />}
              <ul className="space-y-2">
                {stats.areas.map((a) => (
                  <li key={a.id} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full" style={{ background: a.color }} />
                      {a.name}
                    </span>
                    <span className="font-semibold">{a.taskCount}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      )}

      {/* Agenda pequeña */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Próximos eventos de la agenda</h2>
          <Link href="/dashboard/agenda" className="text-xs text-brand-600 hover:underline">
            Ver agenda completa →
          </Link>
        </div>
        {!agenda || agenda.length === 0 ? (
          <EmptyState text="Sin eventos en los próximos 14 días" />
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {agenda.slice(0, 8).map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="w-24 shrink-0 text-xs text-slate-500">
                  {formatDate(e.date)} {e.startTime ?? ''}
                </span>
                <span className="flex-1">
                  <span className="font-medium">{e.title}</span>
                  <span className="ml-2 text-xs text-slate-500">{e.occupation}</span>
                </span>
                {e.area && (
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: e.area.color }} title={e.area.name} />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function addDays(iso: string, days: number) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
