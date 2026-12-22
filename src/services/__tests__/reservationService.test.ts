import { mapReservationToTrip } from '../reservationService';
import { BackendReservation } from '../../types';

const reservation = (overrides: Partial<BackendReservation> = {}): BackendReservation =>
  ({
    reservationId: 10,
    vehicle: { vehicleId: 1, make: 'Tesla', model: 'Model 3', licensePlate: 'X', type: 'ELECTRIC', dailyRate: 89, status: 'AVAILABLE' },
    pickupLocation: { locationId: 1, name: 'Odense Airport', city: 'Odense' },
    returnLocation: { locationId: 1, name: 'Odense Airport', city: 'Odense' },
    pickupDate: '2026-12-20',
    returnDate: '2026-12-23',
    reservationStatus: 'CONFIRMED',
    ...overrides,
  }) as BackendReservation;

describe('mapReservationToTrip', () => {
  beforeAll(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-17T12:00:00Z'));
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  it('maps a future confirmed reservation to an upcoming trip', () => {
    expect(mapReservationToTrip(reservation())).toEqual({
      id: '10',
      reservationId: 10,
      vehicleId: 1,
      carName: 'Tesla Model 3',
      dateRange: '2026-12-20 – 2026-12-23',
      location: 'Odense Airport',
      status: 'Confirmed',
      period: 'upcoming',
    });
  });

  it('puts reservations that already ended under past', () => {
    const trip = mapReservationToTrip(reservation({ pickupDate: '2026-12-01', returnDate: '2026-12-05' }));
    expect(trip.period).toBe('past');
  });

  it('puts cancelled reservations under past even if they are in the future', () => {
    const trip = mapReservationToTrip(reservation({ reservationStatus: 'CANCELLED' }));
    expect(trip.status).toBe('Cancelled');
    expect(trip.period).toBe('past');
  });

  it('maps a pending reservation to Pending', () => {
    expect(mapReservationToTrip(reservation({ reservationStatus: 'PENDING' })).status).toBe('Pending');
  });
});
