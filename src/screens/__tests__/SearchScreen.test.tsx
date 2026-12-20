import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SearchScreen } from '../SearchScreen';
import { vehicleService } from '../../services/vehicleService';
import { locationService } from '../../services/locationService';
import { Car } from '../../types';

jest.mock('../../services/vehicleService', () => ({
  vehicleService: { getAllVehicles: jest.fn() },
}));
jest.mock('../../services/locationService', () => ({
  locationService: { getAllLocations: jest.fn() },
}));

const mockGetAllVehicles = vehicleService.getAllVehicles as jest.Mock;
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

describe('SearchScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mockGetAllLocations.mockResolvedValue([]);
  });

  it('shows a loading message, then the cars from the backend', async () => {
    mockGetAllVehicles.mockResolvedValue(cars);
    await render(<SearchScreen />);

    expect(await screen.findByText('Tesla Model 3')).toBeTruthy();
    expect(screen.getByText('VW Golf')).toBeTruthy();
    expect(screen.queryByText('Loading vehicles from server...')).toBeNull();
  });

  it('tells the user when it is offline and nothing is saved yet', async () => {
    mockGetAllVehicles.mockRejectedValue(new Error('Offline no cache.'));
    await render(<SearchScreen />);

    expect(await screen.findByText(/No connection and no saved data yet\./)).toBeTruthy();
  });

  it('shows "No vehicles available" when the backend returns an empty list', async () => {
    mockGetAllVehicles.mockResolvedValue([]);
    await render(<SearchScreen />);

    expect(await screen.findByText(/No vehicles available\./)).toBeTruthy();
  });

  it('still shows the cars when the locations request fails', async () => {
    mockGetAllVehicles.mockResolvedValue(cars);
    mockGetAllLocations.mockRejectedValue(new Error('offline'));
    await render(<SearchScreen />);

    expect(await screen.findByText('Volvo XC90')).toBeTruthy();
  });

  it('filters the list by category chip', async () => {
    mockGetAllVehicles.mockResolvedValue(cars);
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

  it('only lists cars that are available to book (FR-3.1)', async () => {
    mockGetAllVehicles.mockResolvedValue([
      { ...makeCar('1', 'Toyota Yaris', 'Economy'), status: 'AVAILABLE' },
      { ...makeCar('2', 'BMW X5', 'SUV'), status: 'RENTED' },
      { ...makeCar('3', 'VW Transporter', 'Van'), status: 'RESERVED' },
      { ...makeCar('4', 'Tesla Model 3', 'Electric'), status: 'MAINTENANCE' },
    ]);
    mockGetAllLocations.mockResolvedValue([]);
    await render(<SearchScreen />);

    expect(await screen.findByText('Toyota Yaris')).toBeTruthy();
    expect(screen.queryByText('BMW X5')).toBeNull();
    expect(screen.queryByText('VW Transporter')).toBeNull();
    expect(screen.queryByText('Tesla Model 3')).toBeNull();
  });

  it('filters the list by the text typed in the search bar (FR-3.3)', async () => {
    await render(<SearchScreen cars={cars} />);

    await fireEvent.changeText(screen.getByLabelText('Search vehicles'), 'volvo');

    expect(screen.getByText('Volvo XC90')).toBeTruthy();
    expect(screen.queryByText('VW Golf')).toBeNull();
    expect(screen.queryByText('Tesla Model 3')).toBeNull();
  });

  it('sorts by price: low to high, high to low, then back (FE#16)', async () => {
    const priced = [
      { ...makeCar('1', 'Mid Car', 'Economy'), pricePerDay: 500 },
      { ...makeCar('2', 'Cheap Car', 'Economy'), pricePerDay: 300 },
      { ...makeCar('3', 'Pricey Car', 'Economy'), pricePerDay: 900 },
    ];
    await render(<SearchScreen cars={priced} />);
    const order = () => screen.getAllByText(/ Car$/).map((t) => t.props.children);

    expect(order()).toEqual(['Mid Car', 'Cheap Car', 'Pricey Car']);
    await fireEvent.press(screen.getByText('Sort by price'));
    expect(order()).toEqual(['Cheap Car', 'Mid Car', 'Pricey Car']);
    await fireEvent.press(screen.getByText('Price: low to high'));
    expect(order()).toEqual(['Pricey Car', 'Mid Car', 'Cheap Car']);
    await fireEvent.press(screen.getByText('Price: high to low'));
    expect(order()).toEqual(['Mid Car', 'Cheap Car', 'Pricey Car']);
  });

  it('hides the filter button when it has nothing to do', async () => {
    await render(<SearchScreen cars={cars} />);
    expect(screen.queryByLabelText('Filters')).toBeNull();
  });

  it('opens car details with the car id when a car is tapped', async () => {
    await render(<SearchScreen cars={cars} />);

    await fireEvent.press(screen.getByText('VW Golf'));

    expect(router.push).toHaveBeenCalledWith({ pathname: '/car-details', params: { carId: '2' } });
  });
});
