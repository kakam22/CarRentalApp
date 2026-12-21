// The screen is a route in src/app; its test lives here because every file under src/app becomes a route.
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import PaymentScreen from '../../app/payment';
import { useAuth } from '../../context/AuthContext';
import { vehicleService } from '../../services/vehicleService';
import { reservationService } from '../../services/reservationService';
import { rentalService } from '../../services/rentalService';
import { paymentService } from '../../services/paymentService';

jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);
jest.mock('../../context/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../services/vehicleService', () => ({ vehicleService: { getVehicleById: jest.fn() } }));
jest.mock('../../services/reservationService', () => ({
  reservationService: { createReservation: jest.fn(), confirmReservation: jest.fn() },
}));
jest.mock('../../services/rentalService', () => ({ rentalService: { createRental: jest.fn() } }));
jest.mock('../../services/paymentService', () => ({
  paymentService: { createPayment: jest.fn(), processPayment: jest.fn() },
}));

const car = {
  id: '2',
  vehicleId: 2,
  name: 'Tesla Model 3',
  type: 'Electric',
  pricePerDay: 950,
  seats: 5,
  transmission: 'Auto',
  fuel: 'Electric',
  bags: 2,
  rating: 4.8,
  reviewCount: 10,
  imageUrl: null,
  features: [],
};

async function renderCheckout() {
  await render(<PaymentScreen />);
  await screen.findByText('Payment Method');
}

describe('PaymentScreen payment options (FR-5.1)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({
      user: { id: '1', userId: 1, name: 'John Doe', email: 'john@example.com', phone: '+45 12 34 56 78', isGuest: false },
    });
    (vehicleService.getVehicleById as jest.Mock).mockResolvedValue(car);
    (reservationService.createReservation as jest.Mock).mockResolvedValue({ reservationId: 100 });
    (reservationService.confirmReservation as jest.Mock).mockResolvedValue({});
    (rentalService.createRental as jest.Mock).mockResolvedValue({ rentalId: 200 });
    (paymentService.createPayment as jest.Mock).mockResolvedValue({ paymentId: 300 });
    (paymentService.processPayment as jest.Mock).mockResolvedValue({});
  });

  it('offers card and MobilePay, with card selected first', async () => {
    await renderCheckout();

    expect(screen.getByRole('radio', { name: 'Card' }).props.accessibilityState).toEqual({ checked: true });
    expect(screen.getByRole('radio', { name: 'MobilePay' }).props.accessibilityState).toEqual({ checked: false });
    expect(screen.getByPlaceholderText('Card number')).toBeTruthy();
  });

  it('pays with MobilePay using the phone number from the profile', async () => {
    await renderCheckout();

    await fireEvent.press(screen.getByRole('radio', { name: 'MobilePay' }));
    expect(screen.queryByPlaceholderText('Card number')).toBeNull();
    expect(screen.getByLabelText('MobilePay phone number').props.value).toBe('+45 12 34 56 78');

    await fireEvent.press(screen.getByText(/with MobilePay$/));

    await waitFor(() => expect(router.replace).toHaveBeenCalled());
    expect(paymentService.createPayment).toHaveBeenCalledWith(200, { method: 'MOBILEPAY' });
    expect(paymentService.processPayment).toHaveBeenCalledWith(300);
    expect((router.replace as jest.Mock).mock.calls[0][0].params.paymentMethod).toBe('MobilePay');
  });

  it('sends the amount the backend charged to the receipt (FR-4.1)', async () => {
    (paymentService.processPayment as jest.Mock).mockResolvedValue({
      paymentId: 300,
      amount: 2850,
      paymentDate: '2026-12-21',
      method: 'MOBILEPAY',
      status: 'PAID',
    });
    await renderCheckout();

    await fireEvent.press(screen.getByRole('radio', { name: 'MobilePay' }));
    await fireEvent.press(screen.getByText(/with MobilePay$/));

    await waitFor(() => expect(router.replace).toHaveBeenCalled());
    expect((router.replace as jest.Mock).mock.calls[0][0].params).toMatchObject({
      amountPaid: '2850',
      receiptNo: 'R-300',
      paidOn: '2026-12-21',
      paymentMethod: 'MobilePay',
      dailyRate: '950',
      rentalDays: '3',
    });
  });

  it('shows the total in DKK without extra fees', async () => {
    await renderCheckout();

    // Tesla at 950/day x 3 days
    expect(screen.getByText('Pay 2.850,00 kr.')).toBeTruthy();
    expect(screen.queryByText(/Taxes/)).toBeNull();
  });

  it('does not book anything when the MobilePay number is missing', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: { id: '2', userId: 2, name: 'Jane Smith', email: 'jane@example.com', isGuest: false },
    });
    await renderCheckout();

    await fireEvent.press(screen.getByRole('radio', { name: 'MobilePay' }));
    await fireEvent.press(screen.getByText(/with MobilePay$/));

    expect(screen.getByText('Please enter the phone number registered with MobilePay.')).toBeTruthy();
    expect(reservationService.createReservation).not.toHaveBeenCalled();
  });

  it('does not book anything when the card details are incomplete', async () => {
    await renderCheckout();

    await fireEvent.press(screen.getByText(/^Pay /));

    expect(screen.getByText('Please enter a valid card number.')).toBeTruthy();
    expect(reservationService.createReservation).not.toHaveBeenCalled();
  });

  it('pays by card when the card details are valid', async () => {
    await renderCheckout();

    await fireEvent.changeText(screen.getByPlaceholderText('Card number'), '4242 4242 4242 4242');
    await fireEvent.changeText(screen.getByPlaceholderText('Cardholder name'), 'John Doe');
    await fireEvent.changeText(screen.getByPlaceholderText('MM / YY'), '12/40');
    await fireEvent.changeText(screen.getByPlaceholderText('CVV'), '123');
    await fireEvent.press(screen.getByText(/^Pay /));

    await waitFor(() => expect(router.replace).toHaveBeenCalled());
    expect(paymentService.createPayment).toHaveBeenCalledWith(200, { method: 'CREDIT_CARD' });
    expect((router.replace as jest.Mock).mock.calls[0][0].params.paymentMethod).toBe('Card');
  });
});
