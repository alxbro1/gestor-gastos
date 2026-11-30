import type { Currency } from '@gastos/shared';

const MINOR_UNITS_PER_MAJOR = 100;
const LOCALE = 'es-AR';

const currencyFormatters: Record<Currency, Intl.NumberFormat> = {
  ARS: new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }),
  USD: new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }),
};

const compactArsFormatter = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'ARS',
  notation: 'compact',
  maximumFractionDigits: 1,
});

const rateFormatter = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const percentFormatter = new Intl.NumberFormat(LOCALE, { style: 'percent', maximumFractionDigits: 1 });

export function toMinorUnits(amount: number): number {
  return Math.round(amount * MINOR_UNITS_PER_MAJOR);
}

export function toMajorUnits(amountMinor: number): number {
  return amountMinor / MINOR_UNITS_PER_MAJOR;
}

export function formatMoney(amountMinor: number, currency: Currency = 'ARS'): string {
  return currencyFormatters[currency].format(toMajorUnits(amountMinor));
}

export function formatMoneyMajor(amount: number, currency: Currency = 'ARS'): string {
  return currencyFormatters[currency].format(amount);
}

export function formatCompactArs(amountMinor: number): string {
  return compactArsFormatter.format(toMajorUnits(amountMinor));
}

export function formatRate(rate: number): string {
  return rateFormatter.format(rate);
}

export function formatPercent(ratio: number): string {
  return percentFormatter.format(ratio);
}

export function convertUsdToArs(amountUsd: number, rate: number): number {
  return toMajorUnits(toMinorUnits(amountUsd * rate));
}
