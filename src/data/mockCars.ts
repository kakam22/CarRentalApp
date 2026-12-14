
import { BookingDetails, Car } from '../types';
import { getCachedCar } from '../services/api';

// ==============================
// Mock vehicle data
// ==============================

// Sample vehicle data used for testing and displaying cars
export const mockCars: Car[] = [
  {
    id: 'sedan-model-a',
    name: 'Sedan Model A',
    type: 'Mid-size Sedan',
    pricePerDay: 45,
    seats: 5,
    transmission: 'Auto',
    fuel: 'Gas',
    bags: 2,
    rating: 4.5,
    reviewCount: 128,
    imageUrl: null,
    features: [
      'Air conditioning',
      'Bluetooth',
      'USB charging',
      'Cruise control',
      'Backup camera',
    ],
  },
  {
    id: 'suv-model-b',
    name: 'SUV Model B',
    type: 'Compact SUV',
    pricePerDay: 65,
    seats: 5,
    transmission: 'Auto',
    fuel: 'Gas',
    bags: 3,
    rating: 4.5,
    reviewCount: 94,
    imageUrl: null,
    features: [
      'Air conditioning',
      'Bluetooth',
      'USB charging',
      'All-wheel drive',
      'Heated seats',
    ],
  },
  // Additional sample cars
  {
    id: 'compact-model-c',
    name: 'Compact Model C',
    type: 'Economy Hatchback',
    pricePerDay: 35,
    seats: 5,
    transmission: 'Auto',
    fuel: 'Gas',
    bags: 1,
    rating: 4.5,
    reviewCount: 86,
    imageUrl: null,
    features: [
      'Air conditioning',
      'Bluetooth',
      'USB charging',
      'Apple CarPlay',
    ],
  },
  {
    id: 'compact-model-d',
    name: 'Compact Model C',
    type: 'Economy Hatchback',
    pricePerDay: 35,
    seats: 5,
    transmission: 'Auto',
    fuel: 'Gas',
    bags: 1,
    rating: 4.5,
    reviewCount: 86,
    imageUrl: null,
    features: [
      'Air conditioning',
      'Bluetooth',
      'USB charging',
      'Apple CarPlay',
    ],
  },
  {
    id: 'compact-model-e',
    name: 'Compact Model C',
    type: 'Economy Hatchback',
    pricePerDay: 35,
    seats: 5,
    transmission: 'Auto',
    fuel: 'Gas',
    bags: 1,
    rating: 4.5,
    reviewCount: 86,
    imageUrl: null,
    features: [
      'Air conditioning',
      'Bluetooth',
      'USB charging',
      'Apple CarPlay',
    ],
  },
  {
    id: 'compact-model-f',
    name: 'Compact Model C',
    type: 'Economy Hatchback',
    pricePerDay: 35,
    seats: 5,
    transmission: 'Auto',
    fuel: 'Gas',
    bags: 1,
    rating: 4.5,
    reviewCount: 86,
    imageUrl: null,
    features: [
      'Air conditioning',
      'Bluetooth',
      'USB charging',
      'Apple CarPlay',
    ],
  },
  {
    id: 'compact-model-g',
    name: 'Compact Model C',
    type: 'Economy Hatchback',
    pricePerDay: 35,
    seats: 5,
    transmission: 'Auto',
    fuel: 'Gas',
    bags: 1,
    rating: 4.5,
    reviewCount: 86,
    imageUrl: null,
    features: [
      'Air conditioning',
      'Bluetooth',
      'USB charging',
      'Apple CarPlay',
    ],
  },
];

// ==============================
// Default booking information
// ==============================

// Sample booking details used when no booking information is provided
export const dummyBooking: BookingDetails = {
  pickupLocation: 'Airport Terminal 1',
  pickupDate: 'Sep 25',
  pickupTime: '10:00 AM',
  returnLocation: 'Airport Terminal 1',
  returnDate: 'Sep 28',
  returnTime: '10:00 AM',
  taxesAndFees: 18.50,
  days: 3,
};

// ==============================
// Price calculation
// ==============================

// Defines the structure of the price breakdown
export interface PriceBreakdown {
  dailyRate: number;
  days: number;
  subtotal: number;
  taxesAndFees: number;
  total: number;
}

// Calculates the total rental price
export function computePriceBreakdown(
  pricePerDay: number,
  booking: BookingDetails = dummyBooking
): PriceBreakdown {

  // Gets the daily rate and rental period
  const dailyRate = pricePerDay;
  const days = booking.days;

  // Calculates the rental cost before taxes and fees
  const subtotal = dailyRate * days;

  // Gets the additional taxes and fees
  const taxesAndFees = booking.taxesAndFees;

  // Calculates the final price
  const total = subtotal + taxesAndFees;

  // Returns all price details
  return {
    dailyRate,
    days,
    subtotal,
    taxesAndFees,
    total,
  };
}

// ==============================
// Get a car by ID
// ==============================

// Finds a car using its ID
export function getCarById(id: string): Car {

  // First checks the cached data
  // If not found, searches the mock data
  // If still not found, returns the first sample car
  return getCachedCar(id) ?? mockCars.find((car) => car.id === id) ?? mockCars[0];
}
