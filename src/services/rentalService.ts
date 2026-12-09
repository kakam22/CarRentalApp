import { apiClient } from './apiClient';
import { BackendRental, RentalStatus } from '../types';

export const rentalService = {
  getAllRentals: () =>
    apiClient.get<BackendRental[]>('/api/rentals'),

  getRentalById: (id: number) =>
    apiClient.get<BackendRental>(`/api/rentals/${id}`),

  getRentalsByVehicle: (vehicleId: number) =>
    apiClient.get<BackendRental[]>(`/api/rentals/vehicle/${vehicleId}`),

  getRentalByReservation: (reservationId: number) =>
    apiClient.get<BackendRental>(`/api/rentals/reservation/${reservationId}`),

  getRentalsByStatus: (status: RentalStatus) =>
    apiClient.get<BackendRental[]>(`/api/rentals/status/${status}`),

  createRental: (reservationId: number) =>
    apiClient.post<BackendRental>(`/api/rentals/reservation/${reservationId}`),

  completeRental: (id: number) =>
    apiClient.patch<BackendRental>(`/api/rentals/${id}/complete`),

  cancelRental: (id: number) =>
    apiClient.patch<BackendRental>(`/api/rentals/${id}/cancel`),
};
