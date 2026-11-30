import { describe, it, expect } from 'vitest';
import { shiftMonthKey, isMonthKey } from './dates';

describe('Web Dates Utils', () => {
  it('validates month keys', () => {
    expect(isMonthKey('2026-11')).toBe(true);
    expect(isMonthKey('invalid')).toBe(false);
  });

  it('shifts month keys across years correctly', () => {
    expect(shiftMonthKey('2026-01', -1)).toBe('2025-12');
    expect(shiftMonthKey('2026-11', 2)).toBe('2027-01');
  });
});
