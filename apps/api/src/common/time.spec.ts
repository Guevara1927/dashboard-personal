import { describe, expect, it } from 'vitest';
import { weekRange, zonedNow } from './time';

describe('zonedNow (America/Bogota)', () => {
  it('devuelve offset -300 minutos', () => {
    const z = zonedNow('America/Bogota', new Date('2026-08-29T12:00:00Z'));
    expect(z.offsetMinutes).toBe(-300);
    expect(z.localDate).toBe('2026-08-29');
    expect(z.weekday).toBe(6); // sábado
  });
});

describe('weekRange', () => {
  it('la semana empieza un lunes y dura 7 días', () => {
    const { start, end } = weekRange('America/Bogota', new Date('2026-08-29T12:00:00Z'));
    expect(end.getTime() - start.getTime()).toBe(7 * 864e5);
    // 2026-08-24 es lunes; 00:00 Bogota = 05:00 UTC
    expect(start.toISOString()).toBe('2026-08-24T05:00:00.000Z');
  });
});
