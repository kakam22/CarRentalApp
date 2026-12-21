import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { TripDetailsScreen } from '../TripDetailsScreen';
import { vehicleService } from '../../services/vehicleService';
import { locationService } from '../../services/locationService';
import { addDays, toISODate } from '../../services/bookingDates';

jest.mock('react-native-safe-area-context', () =>
  jest.requireActual('react-native-safe-area-context/jest/mock').default
);
jest.mock('../../services/vehicleService', () => ({ vehicleService: { getVehicleById: jest.fn() } }));
jest.mock('../../services/locationService', () => ({ locationService: { getAllLocations: jest.fn() } }));

const car = {
  id: '1',
  vehicleId: 1,
  name: 'Toyota Yaris',
  type: 'Economy',
  pricePerDay: 350,
  seats: 5,
  transmission: 'Manual',
  fuel: 'Diesel',
  bags: 2,
  rating: 4.8,
  reviewCount: 10,
  imageUrl: null,
  features: [],
};

describe('TripDetailsScreen booking dates (FR-1.1)', () => {
  const today = toISODate(new Date());

  beforeEach(() => {
    jest.clearAllMocks();
    (vehicleService.getVehicleById as jest.Mock).mockResolvedValue(car);
    (locationService.getAllLocations as jest.Mock).mockResolvedValue([
      { locationId: 1, name: 'Odense Central', address: 'Ostre Stationsvej 27', city: 'Odense', country: 'Denmark' },
    ]);
  });

  async function renderScreen() {
    await render(<TripDetailsScreen carId="1" />);
    await screen.findByText('Rental Dates');
  }

  it('starts today for 3 days', async () => {
    await renderScreen();

    expect(screen.getByText('3 days')).toBeTruthy();
    expect(screen.getByText(/^Today, /)).toBeTruthy();
    expect(screen.getByText('1.050,00 kr.')).toBeTruthy();
    // pickup cannot go before today
    expect(screen.getByLabelText('Earlier pickup date').props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('updates the total when the rental length changes', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByLabelText('More days'));
    await fireEvent.press(screen.getByLabelText('More days'));

    expect(screen.getByText('5 days')).toBeTruthy();
    expect(screen.getByText('Total (5 days)')).toBeTruthy();
    expect(screen.getByText('1.750,00 kr.')).toBeTruthy();
  });

  it('never goes below 1 day', async () => {
    await renderScreen();

    for (let i = 0; i < 4; i++) {
      await fireEvent.press(screen.getByLabelText('Fewer days'));
    }

    expect(screen.getByText('1 day')).toBeTruthy();
    expect(screen.getByLabelText('Fewer days').props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('sends the chosen dates on to payment', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByLabelText('Later pickup date'));
    await fireEvent.press(screen.getByLabelText('Later pickup date'));
    await fireEvent.press(screen.getByLabelText('Fewer days'));
    await fireEvent.press(screen.getByText('Continue to Payment'));

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/payment',
      params: expect.objectContaining({
        pickupDate: addDays(today, 2),
        returnDate: addDays(today, 4),
        rentalDays: '2',
      }),
    });
  });
});
