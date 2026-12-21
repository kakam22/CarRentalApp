import React from 'react';
import { Share } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import BookingConfirmationPage from '../BookingConfirmationPage';

jest.mock('react-native-safe-area-context', () =>
  jest.requireActual('react-native-safe-area-context/jest/mock').default
);

const receipt = {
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
};

describe('BookingConfirmationPage receipt (FR-4.1)', () => {
  it('shows the receipt with the amount paid, VAT, method and receipt number', async () => {
    await render(<BookingConfirmationPage {...receipt} />);

    expect(screen.getByText('Receipt')).toBeTruthy();
    expect(screen.getByText('350,00 kr. × 3 days')).toBeTruthy();
    expect(screen.getAllByText('1.050,00 kr.')).toHaveLength(2); // line total and total paid
    expect(screen.getByText('210,00 kr.')).toBeTruthy();
    expect(screen.getByText('MobilePay')).toBeTruthy();
    expect(screen.getByText('2026-12-21')).toBeTruthy();
    expect(screen.getByText('R-100')).toBeTruthy();
  });

  it('shares the receipt as text', async () => {
    const shareSpy = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
    await render(<BookingConfirmationPage {...receipt} />);

    await fireEvent.press(screen.getByLabelText('Share receipt'));

    expect(shareSpy).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining('Total paid: 1.050,00 kr.') })
    );
  });
});
