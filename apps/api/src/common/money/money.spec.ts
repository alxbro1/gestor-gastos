import { toMinor, fromMinor, convertToArsMinor } from './money';

describe('Money utils', () => {
  it('converts major to minor accurately', () => {
    expect(toMinor(10.5)).toBe(1050);
    expect(toMinor(100)).toBe(10000);
    expect(toMinor(0.99)).toBe(99);
  });

  it('converts minor to major accurately', () => {
    expect(fromMinor(1050)).toBe(10.5);
    expect(fromMinor(10000)).toBe(100);
  });

  it('converts USD minor to ARS minor using exchange rate', () => {
    expect(convertToArsMinor(10000, 1200)).toBe(12000000);
  });
});
