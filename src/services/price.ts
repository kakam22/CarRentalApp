// Prices are in Danish kroner (the backend stores DKK) and, as for all Danish
// consumer prices, already include 25% VAT (moms). The total is always
// daily rate x days, the same rule the backend uses when it charges the rental.

export const VAT_RATE = 0.25;

/** 1050 -> "1.050,00 kr." (Danish number format) */
export function formatDKK(amount: number): string {
  const [whole, decimals] = Math.abs(amount).toFixed(2).split('.');
  const withThousands = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${amount < 0 ? '-' : ''}${withThousands},${decimals} kr.`;
}

/** The VAT part of a price that already includes VAT: 1250 -> 250 */
export function vatIncluded(total: number): number {
  return Math.round((total - total / (1 + VAT_RATE)) * 100) / 100;
}

export function rentalTotal(pricePerDay: number, days: number): number {
  return Math.round(pricePerDay * days * 100) / 100;
}
