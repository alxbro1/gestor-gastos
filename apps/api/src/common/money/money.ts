export function toMinor(amount: number): number {
  return Math.round(amount * 100);
}

export function fromMinor(minor: number): number {
  return minor / 100;
}

export function convertToArsMinor(amountMinor: number, exchangeRate: number): number {
  return Math.round(amountMinor * exchangeRate);
}
