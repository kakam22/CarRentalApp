export type VehicleType = 'ECONOMY' | 'SUV' | 'LUXURY' | 'VAN' | 'ELECTRIC';
export type VehicleStatus = 'AVAILABLE' | 'RESERVED' | 'RENTED' | 'MAINTENANCE';
export type ReservationStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED';
export type RentalStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type PaymentMethod = 'CREDIT_CARD' | 'DEBIT_CARD' | 'PAYPAL' | 'MOBILEPAY';
export type PaymentStatus = 'PENDING' | 'PAID' | 'REFUNDED' | 'FAILED';

export interface BackendUser {
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
}

export interface BackendLocation {
  locationId: number;
  name: string;
  address: string;
  city: string;
  country: string;
}

export interface BackendVehicle {
  vehicleId: number;
  make: string;
  model: string;
  licensePlate: string;
  type: VehicleType;
  dailyRate: number;
  status: VehicleStatus;
  transmission?: 'MANUAL' | 'AUTOMATIC';
  fuel?: 'PETROL' | 'DIESEL' | 'ELECTRIC' | 'HYBRID';
  location?: BackendLocation;
}

export interface BackendReservation {
  reservationId?: number;
  user?: BackendUser;
  vehicle: BackendVehicle;
  pickupLocation: BackendLocation;
  returnLocation: BackendLocation;
  pickupDate: string; // 'yyyy-MM-dd'
  returnDate: string; // 'yyyy-MM-dd'
  reservationStatus: ReservationStatus;
}

export interface BackendRental {
  rentalId?: number;
  reservation?: BackendReservation;
  vehicle: BackendVehicle;
  pickupLocation: BackendLocation;
  returnLocation: BackendLocation;
  startDate: string;
  endDate: string;
  totalCost: number;
  status: RentalStatus;
}

export interface BackendPayment {
  paymentId?: number;
  amount?: number;
  paymentDate?: string;
  method: PaymentMethod;
  status: PaymentStatus;
}

// UI Types
export interface Car {
  id: string;
  vehicleId?: number;
  name: string;
  type: string;
  pricePerDay: number;
  seats: number;
  transmission: 'Auto' | 'Manual';
  fuel: string;
  bags: number;
  rating: number;
  reviewCount: number;
  imageUrl: string | null;
  features: string[];
  status?: VehicleStatus;
  licensePlate?: string;
}

export interface BookingDetails {
  pickupLocationId?: number;
  pickupLocation: string;
  pickupDate: string;
  pickupTime: string;
  returnLocationId?: number;
  returnLocation: string;
  returnDate: string;
  returnTime: string;
  taxesAndFees: number;
  days: number;
}

export interface BookingExtra {
  id: string;
  name: string;
  shortName: string;
  pricePerDay: number;
}

export type TripStatus = 'Confirmed' | 'Pending' | 'Completed' | 'Cancelled';

export type TripPeriod = 'upcoming' | 'past';

export interface Trip {
  id: string;
  reservationId?: number;
  rentalId?: number;
  vehicleId?: number;
  carName: string;
  dateRange: string;
  location: string;
  status: TripStatus;
  period: TripPeriod;
}

export interface User {
  id: string;
  userId?: number;
  name: string;
  firstName?: string;
  lastName?: string;
  email: string;
  phone?: string;
  isGuest: boolean;
}
