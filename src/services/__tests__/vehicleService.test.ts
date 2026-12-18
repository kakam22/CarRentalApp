import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from '../apiClient';
import { mapVehicleToCar, vehicleService } from '../vehicleService';
import { BackendVehicle } from '../../types';

jest.mock('../apiClient', () => ({
  ...jest.requireActual('../apiClient'),
  apiClient: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));

const mockGet = apiClient.get as jest.Mock;

const vehicle = (overrides: Partial<BackendVehicle> = {}): BackendVehicle => ({
  vehicleId: 1,
  make: 'Tesla',
  model: 'Model 3',
  licensePlate: 'AB12345',
  type: 'ELECTRIC',
  dailyRate: 89,
  status: 'AVAILABLE' as BackendVehicle['status'],
  ...overrides,
});

describe('mapVehicleToCar', () => {
  it('maps the backend vehicle to the Car type the screens use', () => {
    const car = mapVehicleToCar(vehicle());

    expect(car).toMatchObject({
      id: '1',
      vehicleId: 1,
      name: 'Tesla Model 3',
      type: 'Electric',
      pricePerDay: 89,
      fuel: 'Electric',
      licensePlate: 'AB12345',
    });
    expect(car.features).toContain('Fast charging');
  });

  it('gives vans 8 seats and 4 bags', () => {
    const car = mapVehicleToCar(vehicle({ type: 'VAN' }));
    expect(car.type).toBe('Van');
    expect(car.seats).toBe(8);
    expect(car.bags).toBe(4);
    expect(car.fuel).toBe('Petrol'); // fallback when the backend sends no fuel
  });

  it('uses the gearbox and fuel from the backend (FR-3.2)', () => {
    const car = mapVehicleToCar(vehicle({ type: 'ECONOMY', transmission: 'MANUAL', fuel: 'DIESEL' }));
    expect(car.transmission).toBe('Manual');
    expect(car.fuel).toBe('Diesel');
  });

  it('gives SUVs all-wheel drive', () => {
    const car = mapVehicleToCar(vehicle({ type: 'SUV' }));
    expect(car.type).toBe('SUV');
    expect(car.features).toContain('All-wheel drive');
  });

  it('converts a string daily rate to a number', () => {
    const car = mapVehicleToCar(vehicle({ dailyRate: '45.50' as unknown as number }));
    expect(car.pricePerDay).toBe(45.5);
  });
});

describe('vehicleService (online and offline)', () => {
  beforeEach(async () => {
    mockGet.mockReset();
    await AsyncStorage.clear();
  });

  it('getAllVehicles fetches and maps the list', async () => {
    mockGet.mockResolvedValue([vehicle(), vehicle({ vehicleId: 2, make: 'VW', model: 'Golf', type: 'ECONOMY' })]);

    const cars = await vehicleService.getAllVehicles();

    expect(mockGet).toHaveBeenCalledWith('/api/vehicles');
    expect(cars.map((c) => c.name)).toEqual(['Tesla Model 3', 'VW Golf']);
  });

  it('getAllVehicles shows the saved list when offline (NFR-K1)', async () => {
    mockGet.mockResolvedValueOnce([vehicle()]);
    await vehicleService.getAllVehicles();

    mockGet.mockRejectedValue(new Error('Network request failed'));
    const cars = await vehicleService.getAllVehicles();

    expect(cars).toHaveLength(1);
    expect(cars[0].name).toBe('Tesla Model 3');
  });

  it('getVehicleById falls back to the saved list when offline (NFR-K1)', async () => {
    mockGet.mockResolvedValueOnce([vehicle(), vehicle({ vehicleId: 2, model: 'Model Y' })]);
    await vehicleService.getAllVehicles();

    mockGet.mockRejectedValue(new Error('Network request failed'));
    const car = await vehicleService.getVehicleById(2);

    expect(car.name).toBe('Tesla Model Y');
  });

  it('getVehicleById rethrows when offline and the car was never loaded', async () => {
    mockGet.mockRejectedValue(new Error('Network request failed'));

    await expect(vehicleService.getVehicleById(5)).rejects.toThrow('Network request failed');
  });
});
