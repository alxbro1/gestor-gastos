import { describe, it, expect } from 'vitest';
import { formatMoney, toMinorUnits, toMajorUnits, convertUsdToArs } from './money';

describe('Web Money Utils', () => {
  it('formats ARS and USD correctly', () => {
    expect(formatMoney(105000, 'ARS')).toContain('1.050');
    expect(formatMoney(10000, 'USD')).toContain('100');
  });

  it('converts major and minor correctly', () => {
    expect(toMinorUnits(15.5)).toBe(1550);
    expect(toMajorUnits(1550)).toBe(15.5);
  });

  it('converts USD to ARS properly with exchange rate', () => {
    expect(convertUsdToArs(10, 1200)).toBe(12000);
  });
});
