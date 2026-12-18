import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SearchScreen } from '../SearchScreen';
import { vehicleService } from '../../services/vehicleService';
import { locationService } from '../../services/locationService';
import { Car } from '../../types';

jest.mock('../../services/vehicleService', () => ({
  vehicleService: { getAllVehiclesWithMeta: jest.fn() },
}));
jest.mock('../../services/locationService', () => ({
  locationService: { getAllLocations: jest.fn() },
}));

const mockGetAllVehicles = vehicleService.getAllVehiclesWithMeta as jest.Mock;
const mockGetAllLocations = locationService.getAllLocations as jest.Mock;

const makeCar = (id: string, name: string, type: string): Car => ({
  id,
  name,
  type,
  pricePerDay: 50,
  seats: 5,
  transmission: 'Auto',
  fuel: 'Gas',
  bags: 2,
  rating: 4.5,
  reviewCount: 10,
  imageUrl: null,
  features: [],
});

const cars = [
  makeCar('1', 'Tesla Model 3', 'Electric'),
  makeCar('2', 'VW Golf', 'Economy'),
  makeCar('3', 'Volvo XC90', 'SUV'),
];

// The service now reports whether the list came from the saved copy.
const result = (data: Car[], fromCache = false) => ({ data, fromCache });

describe('SearchScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mockGetAllLocations.mockResolvedValue([]);
  });

  it('shows a loading message, then the cars from the backend', async () => {
    mockGetAllVehicles.mockResolvedValue(result(cars));
    await render(<SearchScreen />);

    expect(await screen.findByText('Tesla Model 3')).toBeTruthy();
    expect(screen.getByText('VW Golf')).toBeTruthy();
    expect(screen.queryByText('Loading vehicles from server...')).toBeNull();
  });

  it('does not show the offline banner when the data is fresh', async () => {
    mockGetAllVehicles.mockResolvedValue(result(cars, false));
    await render(<SearchScreen />);
    await screen.findByText('Tesla Model 3');

    expect(screen.queryByText(/showing saved data/)).toBeNull();
  });

  it('shows the offline banner and the cars when the data comes from the cache', async () => {
    mockGetAllVehicles.mockResolvedValue(result(cars, true));
    await render(<SearchScreen />);

    expect(await screen.findByText('Tesla Model 3')).toBeTruthy();
    expect(screen.getByText(/Offline.*showing saved data/)).toBeTruthy();
  });

  it('tells the user when it is offline and nothing is saved yet', async () => {
    mockGetAllVehicles.mockRejectedValue(new Error('Offline no cache.'));
    await render(<SearchScreen />);

    expect(await screen.findByText(/No connection and no saved data yet\./)).toBeTruthy();
    expect(screen.queryByText(/showing saved data/)).toBeNull();
  });

  it('shows "No vehicles available" when the backend returns an empty list', async () => {
    mockGetAllVehicles.mockResolvedValue(result([]));
    await render(<SearchScreen />);

    expect(await screen.findByText(/No vehicles available\./)).toBeTruthy();
  });

  it('still shows the cars when the locations request fails', async () => {
    mockGetAllVehicles.mockResolvedValue(result(cars));
    mockGetAllLocations.mockRejectedValue(new Error('offline'));
    await render(<SearchScreen />);

    expect(await screen.findByText('Volvo XC90')).toBeTruthy();
  });

  it('filters the list by category chip', async () => {
    mockGetAllVehicles.mockResolvedValue(result(cars));
    await render(<SearchScreen />);
    await screen.findByText('Tesla Model 3');

    await fireEvent.press(screen.getByText('SUV'));

    expect(screen.getByText('Volvo XC90')).toBeTruthy();
    expect(screen.queryByText('Tesla Model 3')).toBeNull();
    expect(screen.queryByText('VW Golf')).toBeNull();
  });

  it('uses cars passed as props without calling the backend', async () => {
    await render(<SearchScreen cars={cars} />);

    expect(screen.getByText('VW Golf')).toBeTruthy();
    expect(mockGetAllVehicles).not.toHaveBeenCalled();
  });

  it('opens car details with the car id when a car is tapped', async () => {
    await render(<SearchScreen cars={cars} />);

    await fireEvent.press(screen.getByText('VW Golf'));

    expect(router.push).toHaveBeenCalledWith({ pathname: '/car-details', params: { carId: '2' } });
  });
});