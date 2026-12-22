import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { CarDetailsScreen } from '../CarDetailsScreen';
import { Car } from '../../types';
import { locationService } from '../../services/locationService';
import { addDays, formatDisplayDate, toISODate } from '../../services/bookingDates';

jest.mock('react-native-safe-area-context', () =>
  jest.requireActual('react-native-safe-area-context/jest/mock').default
);
jest.mock('../../services/vehicleService', () => ({ vehicleService: { getVehicleById: jest.fn() } }));
jest.mock('../../services/locationService', () => ({ locationService: { getLocationById: jest.fn(), getAllLocations: jest.fn() } }));

const car: Car = {
  id: '10',
  vehicleId: 10,
  name: 'Volvo XC60',
  type: 'SUV',
  pricePerDay: 895,
  seats: 5,
  transmission: 'Auto',
  fuel: 'Hybrid',
  bags: 3,
  rating: 4.8,
  reviewCount: 10,
  imageUrl: null,
  features: [],
};

describe('CarDetailsScreen price preview', () => {
  beforeEach(() => {
    (locationService.getLocationById as jest.Mock).mockResolvedValue(null);
    (locationService.getAllLocations as jest.Mock).mockResolvedValue([]);
  });

  it('shows real dates for the 3-day example, not "Today / In 3 days"', async () => {
    await render(<CarDetailsScreen car={car} />);

    const today = toISODate(new Date());
    expect(await screen.findByText(`${formatDisplayDate(today)}, 10:00 AM`)).toBeTruthy();
    expect(screen.getByText(`${formatDisplayDate(addDays(today, 3))}, 10:00 AM`)).toBeTruthy();
    expect(screen.queryByText(/In 3 days/)).toBeNull();
    expect(screen.getByText('2.685,00 kr.')).toBeTruthy();
    expect(screen.getByText(/You choose your own dates on the next step/)).toBeTruthy();
  });
});
