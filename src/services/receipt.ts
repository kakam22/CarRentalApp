// FR-4.1: the receipt shown after a booking is confirmed, and the plain-text
// version the customer can share or save as proof of purchase.
import { formatDKK, vatIncluded } from './price';

export interface Receipt {
  receiptNo: string;
  bookingId: string;
  paidOn: string;
  paymentMethod: string;
  vehicle: string;
  pickupDate: string;
  pickupLocation: string;
  returnDate: string;
  returnLocation: string;
  dailyRate: number;
  rentalDays: number;
  amountPaid: number;
}

export function buildReceiptText(r: Receipt): string {
  return [
    'Car rental receipt',
    `Receipt no.: ${r.receiptNo || '-'}`,
    `Booking: ${r.bookingId}`,
    `Paid on: ${r.paidOn}`,
    `Payment method: ${r.paymentMethod}`,
    '',
    `Vehicle: ${r.vehicle}`,
    `Pickup: ${r.pickupDate}, ${r.pickupLocation}`,
    `Return: ${r.returnDate}, ${r.returnLocation}`,
    '',
    `${formatDKK(r.dailyRate)} x ${r.rentalDays} days`,
    `Total paid: ${formatDKK(r.amountPaid)}`,
    `Incl. 25% VAT: ${formatDKK(vatIncluded(r.amountPaid))}`,
  ].join('\n');
}
