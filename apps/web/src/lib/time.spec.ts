import { describe, expect, it } from 'vitest';
import { weekProgressFromWeekday } from './time';

describe('weekProgressFromWeekday', () => {
  it('lunes = 0%', () => expect(weekProgressFromWeekday(1)).toBe(0));
  it('jueves ≈ 43%', () => expect(weekProgressFromWeekday(4)).toBe(43));
  it('domingo ≈ 86%', () => expect(weekProgressFromWeekday(7)).toBe(86));
  it('acota fuera de rango', () => expect(weekProgressFromWeekday(99)).toBe(86));
});
