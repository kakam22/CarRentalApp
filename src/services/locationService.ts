import { apiClient } from './apiClient';
import { BackendLocation } from '../types';
import { fetchWithCache } from './cache';

export const locationService = {
 getAllLocations: () =>
    fetchWithCache<BackendLocation[]>('locations', () =>
      apiClient.get<BackendLocation[]>('/api/locations')
    ),

  getLocationById: (id: number) =>
    apiClient.get<BackendLocation>(`/api/locations/${id}`),

  getLocationsByCity: (city: string) =>
    apiClient.get<BackendLocation[]>(`/api/locations/city/${encodeURIComponent(city)}`),

  getLocationsByCountry: (country: string) =>
    apiClient.get<BackendLocation[]>(`/api/locations/country/${encodeURIComponent(country)}`),

  searchLocations: (city: string, country: string) =>
    apiClient.get<BackendLocation[]>(
      `/api/locations/search?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}`
    ),

  createLocation: (location: Omit<BackendLocation, 'locationId'>) =>
    apiClient.post<BackendLocation>('/api/locations', location),

  deleteLocation: (id: number) =>
    apiClient.delete<void>(`/api/locations/${id}`),
};
