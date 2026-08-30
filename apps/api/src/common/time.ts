/**
 * Utilidades de tiempo con zona horaria de negocio (por defecto America/Bogota).
 * No dependemos de librerías externas: usamos Intl para leer la hora local.
 */

export interface ZonedNow {
  timezone: string;
  iso: string; // instante actual en UTC (ISO)
  localISO: string; // "YYYY-MM-DDTHH:mm:ss" en hora local de la zona
  localDate: string; // "YYYY-MM-DD"
  weekday: number; // 1 (lunes) .. 7 (domingo)
  offsetMinutes: number; // desplazamiento de la zona respecto a UTC
}

function partsInZone(date: Date, timeZone: string) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    weekday: 'short',
  });
  const map: Record<string, string> = {};
  for (const p of fmt.formatToParts(date)) map[p.type] = p.value;
  return map;
}

/** Desplazamiento (en minutos) de la zona respecto a UTC para ese instante. */
export function zoneOffsetMinutes(date: Date, timeZone: string): number {
  const p = partsInZone(date, timeZone);
  const asUTC = Date.UTC(
    Number(p.year),
    Number(p.month) - 1,
    Number(p.day),
    Number(p.hour === '24' ? '0' : p.hour),
    Number(p.minute),
    Number(p.second),
  );
  return Math.round((asUTC - date.getTime()) / 60000);
}

const WEEKDAY_INDEX: Record<string, number> = {
  Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7,
};

export function zonedNow(timezone: string, now: Date = new Date()): ZonedNow {
  const p = partsInZone(now, timezone);
  const hour = p.hour === '24' ? '00' : p.hour;
  return {
    timezone,
    iso: now.toISOString(),
    localISO: `${p.year}-${p.month}-${p.day}T${hour}:${p.minute}:${p.second}`,
    localDate: `${p.year}-${p.month}-${p.day}`,
    weekday: WEEKDAY_INDEX[p.weekday] ?? 1,
    offsetMinutes: zoneOffsetMinutes(now, timezone),
  };
}

/**
 * Devuelve [inicioSemana, finSemana) como instantes UTC, donde la semana
 * empieza el lunes 00:00 en la zona indicada y dura 7 días.
 */
export function weekRange(timezone: string, now: Date = new Date()) {
  const z = zonedNow(timezone, now);
  const [y, m, d] = z.localDate.split('-').map(Number);
  const offsetMs = z.offsetMinutes * 60000;

  // Medianoche local de "hoy" convertida a UTC.
  const todayLocalMidnightUTC = Date.UTC(y, m - 1, d) - offsetMs;
  const start = new Date(todayLocalMidnightUTC - (z.weekday - 1) * 864e5);
  const end = new Date(start.getTime() + 7 * 864e5);
  return { start, end, weekday: z.weekday };
}
