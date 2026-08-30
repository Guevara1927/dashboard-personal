'use client';

import { useEffect, useState } from 'react';
import { clockLabel, weekProgressFromWeekday } from '@/lib/time';

/** Reloj en vivo con la hora local de Cali (America/Bogota). */
export function LiveClock({ compact = false }: { compact?: boolean }) {
  const [now, setNow] = useState(() => clockLabel());

  useEffect(() => {
    const id = setInterval(() => setNow(clockLabel()), 1000);
    return () => clearInterval(id);
  }, []);

  if (compact) {
    return (
      <div className="rounded-lg bg-slate-100 px-3 py-2 text-xs dark:bg-slate-800">
        <p className="font-semibold tabular-nums">{now.time}</p>
        <p className="text-slate-500">
          {now.dayName}, {now.dateText}
        </p>
        <p className="text-[10px] text-slate-400">{now.timezone}</p>
      </div>
    );
  }

  const progress = weekProgressFromWeekday(now.weekday);
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-baseline justify-between">
        <div>
          <p className="text-2xl font-bold tabular-nums">{now.time}</p>
          <p className="text-sm text-slate-500">
            {now.dayName}, {now.dateText} · {now.timezone}
          </p>
        </div>
        <span className="text-xs text-slate-400">Semana {progress}% transcurrida</span>
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}
