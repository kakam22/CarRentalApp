import { formatDKK, rentalTotal, vatIncluded } from '../price';
import { buildReceiptText } from '../receipt';

describe('formatDKK', () => {
  it.each([
    [350, '350,00 kr.'],
    [1050, '1.050,00 kr.'],
    [1234567.5, '1.234.567,50 kr.'],
    [0, '0,00 kr.'],
  ])('formats %p as %p', (amount, expected) => {
    expect(formatDKK(amount)).toBe(expected);
  });
});

describe('prices', () => {
  it('total is daily rate x days, with no extra fee (same as the backend)', () => {
    expect(rentalTotal(350, 3)).toBe(1050);
  });

  it('works out the 25% VAT already included in a price', () => {
    expect(vatIncluded(1250)).toBe(250);
    expect(vatIncluded(1050)).toBe(210);
  });
});

describe('buildReceiptText (FR-4.1)', () => {
  it('contains everything needed as proof of purchase', () => {
    const text = buildReceiptText({
      receiptNo: 'R-100',
      bookingId: 'RES-100',
      paidOn: '2026-12-21',
      paymentMethod: 'MobilePay',
      vehicle: 'Toyota Yaris',
      pickupDate: '2026-12-21, 10:00 AM',
      pickupLocation: 'Odense Central, Denmark',
      returnDate: '2026-12-24, 10:00 AM',
      returnLocation: 'Odense Central, Denmark',
      dailyRate: 350,
      rentalDays: 3,
      amountPaid: 1050,
    });

    expect(text).toContain('Receipt no.: R-100');
    expect(text).toContain('Booking: RES-100');
    expect(text).toContain('Paid on: 2026-12-21');
    expect(text).toContain('Payment method: MobilePay');
    expect(text).toContain('Vehicle: Toyota Yaris');
    expect(text).toContain('350,00 kr. x 3 days');
    expect(text).toContain('Total paid: 1.050,00 kr.');
    expect(text).toContain('Incl. 25% VAT: 210,00 kr.');
  });
});
