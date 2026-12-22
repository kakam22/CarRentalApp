import { apiClient } from './apiClient';
import { BackendReservation, ReservationStatus, Trip, TripStatus } from '../types';

export interface CreateReservationPayload {
  user: { userId: number };
  vehicle: { vehicleId: number };
  pickupLocation: { locationId: number };
  returnLocation: { locationId: number };
  pickupDate: string; // 'yyyy-MM-dd'
  returnDate: string; // 'yyyy-MM-dd'
}

export const mapReservationToTrip = (reservation: BackendReservation): Trip => {
  const pickup = reservation.pickupDate;
  const returnDate = reservation.returnDate;

  // Compare with today
  const today = new Date().toISOString().split('T')[0];
  const isPast = returnDate < today || reservation.reservationStatus === 'CANCELLED';

  const statusMap: Record<ReservationStatus, TripStatus> = {
    CONFIRMED: 'Confirmed',
    PENDING: 'Pending',
    CANCELLED: 'Cancelled',
  };

  return {
    id: String(reservation.reservationId ?? Math.random()),
    reservationId: reservation.reservationId,
    vehicleId: reservation.vehicle?.vehicleId,
    carName: reservation.vehicle ? `${reservation.vehicle.make} ${reservation.vehicle.model}` : 'Vehicle',
    dateRange: `${pickup} – ${returnDate}`,
    location: reservation.pickupLocation?.name ?? 'Pickup Location',
    status: statusMap[reservation.reservationStatus] ?? 'Pending',
    period: isPast ? 'past' : 'upcoming',
  };
};

export const reservationService = {
  getAllReservations: () =>
    apiClient.get<BackendReservation[]>('/api/reservations'),

  getReservationById: (id: number) =>
    apiClient.get<BackendReservation>(`/api/reservations/${id}`),

  getReservationsByCustomer: (customerId: number) =>
    apiClient.get<BackendReservation[]>(`/api/reservations/customer/${customerId}`),

  getReservationsByVehicle: (vehicleId: number) =>
    apiClient.get<BackendReservation[]>(`/api/reservations/vehicle/${vehicleId}`),

  getReservationsByStatus: (status: ReservationStatus) =>
    apiClient.get<BackendReservation[]>(`/api/reservations/status/${status}`),

  createReservation: (data: CreateReservationPayload) =>
    apiClient.post<BackendReservation>('/api/reservations', data),

  confirmReservation: (id: number) =>
    apiClient.patch<BackendReservation>(`/api/reservations/${id}/confirm`),

  cancelReservation: (id: number) =>
    apiClient.patch<BackendReservation>(`/api/reservations/${id}/cancel`),
};
