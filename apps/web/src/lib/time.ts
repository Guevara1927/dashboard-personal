import { APP_TZ } from './api';

/** Partes de fecha/hora en la zona de negocio (Cali / America/Bogota). */
export function partsInAppTz(date = new Date()) {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    weekday: 'short',
  });
  const m: Record<string, string> = {};
  for (const p of f.formatToParts(date)) m[p.type] = p.value;
  const idx: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
  return {
    year: m.year,
    month: m.month,
    day: m.day,
    hour: m.hour === '24' ? '00' : m.hour,
    minute: m.minute,
    second: m.second,
    isoDate: `${m.year}-${m.month}-${m.day}`,
    weekday: idx[m.weekday] ?? 1, // 1 = lunes ... 7 = domingo
  };
}

const DAY_NAMES = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

/** Cadena legible "Lunes, 29 de agosto de 2026 · 08:41:05" en hora de Cali. */
export function clockLabel(date = new Date()) {
  const p = partsInAppTz(date);
  const long = new Intl.DateTimeFormat('es-CO', {
    timeZone: APP_TZ,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
  return {
    dayName: DAY_NAMES[p.weekday],
    dateText: long,
    time: `${p.hour}:${p.minute}:${p.second}`,
    weekday: p.weekday,
    timezone: APP_TZ,
  };
}

/** % de la semana transcurrido según el día (lunes=1 → 0%, domingo=7). */
export function weekProgressFromWeekday(weekday: number): number {
  return Math.round(((Math.min(Math.max(weekday, 1), 7) - 1) / 7) * 100);
}

export function formatDate(iso: string | null | undefined, withTime = false): string {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: APP_TZ,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(new Date(iso));
}

/** "YYYY-MM-DD" de hoy en la zona de negocio (para <input type=date>). */
export function todayISODate(): string {
  return partsInAppTz().isoDate;
}
