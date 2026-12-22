import { BookingExtra } from '../types';

export const bookingExtras: BookingExtra[] = [
  { id: 'insurance', name: 'Insurance coverage', shortName: 'Insurance', pricePerDay: 12 },
  { id: 'gps', name: 'GPS navigation', shortName: 'GPS', pricePerDay: 8 },
  { id: 'child-seat', name: 'Child seat', shortName: 'Child seat', pricePerDay: 5 },
];

export function computeExtrasCost(selectedIds: string[], days: number): number {
  return bookingExtras
    .filter((extra) => selectedIds.includes(extra.id))
    .reduce((sum, extra) => sum + extra.pricePerDay * days, 0);
}
