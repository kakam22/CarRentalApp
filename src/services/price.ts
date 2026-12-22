
export const VAT_RATE = 0.25;

export function formatDKK(amount: number): string {
  const [whole, decimals] = Math.abs(amount).toFixed(2).split('.');
  const withThousands = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${amount < 0 ? '-' : ''}${withThousands},${decimals} kr.`;
}

export function vatIncluded(total: number): number {
  return Math.round((total - total / (1 + VAT_RATE)) * 100) / 100;
}

export function rentalTotal(pricePerDay: number, days: number): number {
  return Math.round(pricePerDay * days * 100) / 100;
}
