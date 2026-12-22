import React from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { TripsScreen } from '../TripsScreen';
import { useAuth } from '../../context/AuthContext';
import { useSync } from '../../context/SyncContext';
import { reservationService } from '../../services/reservationService';
import { BackendReservation } from '../../types';

jest.mock('react-native-safe-area-context', () =>
  jest.requireActual('react-native-safe-area-context/jest/mock').default
);
jest.mock('../../context/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../context/SyncContext', () => ({ useSync: jest.fn() }));
jest.mock('../../services/reservationService', () => ({
  ...jest.requireActual('../../services/reservationService'),
  reservationService: { getReservationsByCustomer: jest.fn(), cancelReservation: jest.fn() },
}));

const mockGetReservations = reservationService.getReservationsByCustomer as jest.Mock;
const mockCancel = reservationService.cancelReservation as jest.Mock;

const booking = (id: number, make: string, status: BackendReservation['reservationStatus']) =>
  ({
    reservationId: id,
    vehicle: { vehicleId: id, make, model: 'Test' },
    pickupDate: '2099-01-10',
    returnDate: '2099-01-13',
    reservationStatus: status,
  }) as unknown as BackendReservation;

type AlertButton = { text: string; onPress?: () => void | Promise<void> };

const mockEnqueue = jest.fn();
const mockRetry = jest.fn();
const syncState = (actions: unknown[] = []) => ({
  actions,
  enqueue: mockEnqueue,
  retry: mockRetry,
  dismiss: jest.fn(),
  completedCount: 0,
});

describe('TripsScreen cancel all (FR-2.2)', () => {
  let alertSpy: jest.SpyInstance;

  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (useAuth as jest.Mock).mockReturnValue({ user: { id: '1', userId: 1, isGuest: false } });
    (useSync as jest.Mock).mockReturnValue(syncState());
  });

  it('asks first, then cancels every upcoming booking', async () => {
    mockGetReservations.mockResolvedValue([
      booking(1, 'Toyota', 'CONFIRMED'),
      booking(2, 'Mercedes', 'PENDING'),
      booking(3, 'BMW', 'CANCELLED'),
    ]);
    mockCancel.mockResolvedValue({});
    await render(<TripsScreen />);

    await fireEvent.press(await screen.findByLabelText('Cancel all upcoming bookings'));
    expect(mockCancel).not.toHaveBeenCalled();

    const [title, , buttons] = alertSpy.mock.calls[0] as [string, string, AlertButton[]];
    expect(title).toBe('Cancel all bookings?');
    await act(async () => buttons.find((b) => b.text === 'Cancel all')!.onPress!());

    expect(mockCancel).toHaveBeenCalledTimes(2);
    expect(mockCancel).toHaveBeenCalledWith(1);
    expect(mockCancel).toHaveBeenCalledWith(2);
    await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('Bookings cancelled', expect.any(String)));
  });

  it('says how many failed when some cannot be cancelled', async () => {
    mockGetReservations.mockResolvedValue([booking(1, 'Toyota', 'CONFIRMED'), booking(2, 'Mercedes', 'CONFIRMED')]);
    mockCancel.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('offline'));
    await render(<TripsScreen />);

    await fireEvent.press(await screen.findByLabelText('Cancel all upcoming bookings'));
    const buttons = alertSpy.mock.calls[0][2] as AlertButton[];
    await act(async () => buttons.find((b) => b.text === 'Cancel all')!.onPress!());

    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith('Some bookings were not cancelled', expect.stringContaining('1 of 2'))
    );
  });

  it('does not offer cancel all for a single booking', async () => {
    mockGetReservations.mockResolvedValue([booking(1, 'Toyota', 'CONFIRMED')]);
    await render(<TripsScreen />);

    expect(await screen.findByText('Toyota Test')).toBeTruthy();
    expect(screen.queryByLabelText('Cancel all upcoming bookings')).toBeNull();
  });
});

describe('TripsScreen sync status (NFR-K2, NFR-K3)', () => {
  let alertSpy: jest.SpyInstance;

  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (useAuth as jest.Mock).mockReturnValue({ user: { id: '1', userId: 1, isGuest: false } });
  });

  it('shows the actions that are waiting, with retry on failed ones', async () => {
    mockGetReservations.mockResolvedValue([]);
    (useSync as jest.Mock).mockReturnValue(
      syncState([
        { id: 'a', userId: 1, kind: 'booking', label: 'Booking Volvo XC60', status: 'pending' },
        { id: 'b', userId: 1, kind: 'cancel', label: 'Cancel booking Audi A6 (#7)', status: 'failed', lastError: 'Server error' },
        { id: 'c', userId: 2, kind: 'booking', label: 'Someone else', status: 'pending' },
      ])
    );
    await render(<TripsScreen />);

    expect(await screen.findByText('Waiting to sync')).toBeTruthy();
    expect(screen.getByText('Booking Volvo XC60')).toBeTruthy();
    expect(screen.getByText('Waiting for connection, will retry automatically')).toBeTruthy();
    expect(screen.getByText(/Could not be sent/)).toBeTruthy();
    expect(screen.queryByText('Someone else')).toBeNull();

    await fireEvent.press(screen.getByLabelText('Try again: Cancel booking Audi A6 (#7)'));
    expect(mockRetry).toHaveBeenCalledWith('b');
  });

  it('keeps a cancellation for later when there is no connection', async () => {
    mockGetReservations.mockResolvedValue([booking(1, 'Toyota', 'CONFIRMED')]);
    mockCancel.mockRejectedValue({ status: 0, message: 'Network request failed' });
    (useSync as jest.Mock).mockReturnValue(syncState());
    await render(<TripsScreen />);

    await fireEvent.press(await screen.findByText('Toyota Test'));
    const [, , buttons] = alertSpy.mock.calls[0] as [string, string, AlertButton[]];
    await act(async () => buttons.find((b) => b.text === 'Cancel Reservation')!.onPress!());

    expect(mockEnqueue).toHaveBeenCalledWith(expect.objectContaining({ kind: 'cancel', reservationId: 1, userId: 1 }));
    expect(alertSpy.mock.calls[1][0]).toBe('Cancellation saved');
  });
});
