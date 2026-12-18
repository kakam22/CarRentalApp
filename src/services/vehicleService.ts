import { apiClient } from './apiClient';
import { BackendVehicle, Car, VehicleStatus, VehicleType } from '../types';
import { fetchWithCache, fetchWithCacheMeta } from './cache';

const formatVehicleType = (type: VehicleType): string => {
  switch (type) {
    case 'ECONOMY':
      return 'Economy';
    case 'SUV':
      return 'SUV';
    case 'LUXURY':
      return 'Luxury';
    case 'VAN':
      return 'Van';
    case 'ELECTRIC':
      return 'Electric';
    default:
      return type;
  }
};

export const mapVehicleToCar = (vehicle: BackendVehicle): Car => {
  const isElectric = vehicle.type === 'ELECTRIC';
  const isVan = vehicle.type === 'VAN';
  const isSuv = vehicle.type === 'SUV';

  return {
    id: String(vehicle.vehicleId),
    vehicleId: vehicle.vehicleId,
    name: `${vehicle.make} ${vehicle.model}`,
    type: formatVehicleType(vehicle.type),
    pricePerDay: Number(vehicle.dailyRate),
    seats: isVan ? 8 : 5,
    transmission: 'Auto',
    fuel: isElectric ? 'Electric' : 'Gas',
    bags: isVan ? 4 : isSuv ? 3 : 2,
    rating: 4.8,
    reviewCount: 94,
    imageUrl: null,
    features: [
      'Air conditioning',
      'Bluetooth',
      'USB charging',
      ...(isElectric ? ['Fast charging', 'Autopilot'] : ['Cruise control']),
      ...(isSuv ? ['All-wheel drive'] : ['Backup camera']),
    ],
    status: vehicle.status,
    licensePlate: vehicle.licensePlate,
  };
};

const fetchAllCars = async (): Promise<Car[]> => {
  const list = await apiClient.get<BackendVehicle[]>('/api/vehicles');
  return list.map(mapVehicleToCar);
};

const loadAllCars = () => fetchWithCache<Car[]>('cars', fetchAllCars);

// Same list, plus fromCache = true when the saved copy was used (offline)
const loadAllCarsWithMeta = () => fetchWithCacheMeta<Car[]>('cars', fetchAllCars);

export const vehicleService = {
  getAllVehicles: loadAllCars,

  getAllVehiclesWithMeta: loadAllCarsWithMeta,

  getVehicleById: async (id: number | string): Promise<Car> => {
    try {
      const vehicle = await apiClient.get<BackendVehicle>(`/api/vehicles/${id}`);
      return mapVehicleToCar(vehicle);
    } catch (e) {
      // Offline: look the car up in the saved list
      const cars = await loadAllCars().catch(() => [] as Car[]);
      const saved = cars.find((c) => c.id === String(id));
      if (saved) return saved;
      throw e;
    }
  },

  getVehiclesByType: async (type: VehicleType): Promise<Car[]> => {
    const list = await apiClient.get<BackendVehicle[]>(`/api/vehicles/type/${type}`);
    return list.map(mapVehicleToCar);
  },

  getVehiclesByStatus: async (status: VehicleStatus): Promise<Car[]> => {
    const list = await apiClient.get<BackendVehicle[]>(`/api/vehicles/status/${status}`);
    return list.map(mapVehicleToCar);
  },

  getVehiclesByLocation: async (locationId: number): Promise<Car[]> => {
    const list = await apiClient.get<BackendVehicle[]>(`/api/vehicles/location/${locationId}`);
    return list.map(mapVehicleToCar);
  },

  createVehicle: (vehicle: Omit<BackendVehicle, 'vehicleId'>) =>
    apiClient.post<BackendVehicle>('/api/vehicles', vehicle),

  updateVehicleStatus: (id: number, status: VehicleStatus) =>
    apiClient.patch<BackendVehicle>(`/api/vehicles/${id}/status?status=${status}`),

  deleteVehicle: (id: number) =>
    apiClient.delete<void>(`/api/vehicles/${id}`),
};