
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Car, Trip, TripStatus } from '../types';

// ==============================
// API settings
// ==============================

// Backend server URL
// 10.0.2.2 connects the Android Emulator to the PC's localhost
export const BASE_URL = 'http://10.0.2.2:8080';

// Maximum waiting time for API requests (10 seconds)
const TIMEOUT_MS = 10000;

// Defines the possible results of an API request
// If successful, it returns data and cache information
// If failed, it returns an error message
export type ApiResult<T> =
  | { ok: true; data: T; fromCache: boolean }
  | { ok: false; error: string };

// ==============================
// Error handling
// ==============================

// Converts an error into a readable message
function errorMessage(e: unknown): string {
  // Check if the request was cancelled because of a timeout
  if (e instanceof Error && e.name === 'AbortError')
    return 'Request timed out';

  // Return the normal error message
  if (e instanceof Error) return e.message;

  // Return a message for unknown errors
  return 'Unknown error';
}

// ==============================
// Common API request function
// ==============================

// Sends an HTTP request to the backend server
// T represents the type of data returned by the server
async function request<T>(
  path: string,
  init?: RequestInit
): Promise<T> {

  // Creates a controller to stop the request if needed
  const controller = new AbortController();

  // Stops the request if it takes more than 10 seconds
  const timer = setTimeout(
    () => controller.abort(),
    TIMEOUT_MS
  );

  try {
    // Sends a request to the backend server
    const res = await fetch(`${BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,

      // Sets the data format to JSON
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {})
      },
    });

    // Checks if the server response was successful
    if (!res.ok) throw new Error(`Server error ${res.status}`);

    // Converts the response into JSON and returns it
    return (await res.json()) as T;

  } finally {
    // Clears the timeout after the request finishes
    clearTimeout(timer);
  }
}

// ==============================
// GET request with cache
// ==============================

// Gets data from the server
// If the request fails, it tries to use saved data
async function cachedGet<T>(
  path: string,
  cacheKey: string
): Promise<ApiResult<T>> {

  try {
    // Gets the latest data from the backend
    const data = await request<T>(path);

    // Saves the received data on the device
    await AsyncStorage.setItem(
      cacheKey,
      JSON.stringify(data)
    );

    // Returns the data from the server
    return { ok: true, data, fromCache: false };

  } catch (e) {
    // If the request fails, checks for saved data
    const saved = await AsyncStorage.getItem(cacheKey);

    // Uses the saved data if it is available
    if (saved)
      return {
        ok: true,
        data: JSON.parse(saved) as T,
        fromCache: true
      };

    // Returns an error if no saved data is available
    return { ok: false, error: errorMessage(e) };
  }
}

// ==============================
// Vehicle data conversion
// ==============================

// Defines the vehicle data received from the backend
type BackendVehicle = {
  vehicleId: number;
  make: string;
  model: string;
  licensePlate: string;
  type: string;
  dailyRate: number;
  status: string;
};

// Converts backend vehicle types into display names
const TYPE_LABELS: Record<string, string> = {
  ECONOMY: 'Economy',
  SUV: 'SUV',
  LUXURY: 'Luxury',
  VAN: 'Van',
  ELECTRIC: 'Electric',
};

// Converts backend vehicle data into the Car format used by the app
const toCar = (v: BackendVehicle): Car => ({
  // Converts the vehicle ID into a string
  id: String(v.vehicleId),

  // Combines the vehicle make and model
  name: `${v.make} ${v.model}`,

  // Converts the vehicle type into a display name
  type: TYPE_LABELS[v.type] ?? v.type,

  // Sets the daily rental price
  pricePerDay: Number(v.dailyRate),

  // Sets default vehicle information
  seats: 5,
  transmission: 'Auto',

  // Sets the fuel type based on the vehicle type
  fuel: v.type === 'ELECTRIC' ? 'Electric' : 'Petrol',

  bags: 2,
  rating: 4.5,
  reviewCount: 0,

  // No vehicle image is provided
  imageUrl: null,

  // No additional features are set
  features: [],
});

// ==============================
// Temporary vehicle storage
// ==============================

// Stores vehicle information in memory
// The vehicle ID is used as the key
const carStore = new Map<string, Car>();

// Gets a saved vehicle using its ID
export const getCachedCar = (id: string): Car | undefined =>
  carStore.get(id);

// ==============================
// Get all vehicles
// ==============================

// Gets the list of all available vehicles
export async function getVehicles(): Promise<ApiResult<Car[]>> {

  // Gets vehicle data and saves it in AsyncStorage
  const r = await cachedGet<BackendVehicle[]>(
    '/api/vehicles',
    'cache:vehicles'
  );

  // Returns an error if the request fails
  if (!r.ok) return r;

  // Converts backend data into the Car format
  const cars = r.data.map(toCar);

  // Saves each vehicle in memory
  cars.forEach((c) => carStore.set(c.id, c));

  // Returns the converted vehicle list
  return { ...r, data: cars };
}

// ==============================
// Get one vehicle
// ==============================

// Gets detailed information about one vehicle
export async function getVehicle(id: string): Promise<ApiResult<Car>> {

  // Gets vehicle information using its ID
  const r = await cachedGet<BackendVehicle>(
    `/api/vehicles/${id}`,
    `cache:vehicle:${id}`
  );

  // Returns an error if the request fails
  if (!r.ok) return r;

  // Converts backend data into the Car format
  const car = toCar(r.data);

  // Saves the vehicle information in memory
  carStore.set(car.id, car);

  // Returns the converted vehicle information
  return { ...r, data: car };
}

// ==============================
// Reservation data types
// ==============================

// Defines location information received from the backend
type BackendLocation = {
  locationId?: number;
  name?: string;
  city?: string;
};

// Defines reservation information received from the backend
type BackendReservation = {
  reservationId?: number;
  vehicle: BackendVehicle;
  pickupLocation?: BackendLocation;
  returnLocation?: BackendLocation;
  pickupDate: string;
  returnDate: string;

  // Defines the possible reservation statuses
  reservationStatus: 'PENDING' | 'CONFIRMED' | 'CANCELLED';
};

// English month names used for date formatting
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

// ==============================
// Date formatting
// ==============================

// Converts a date into a short format, such as Jan 10
function shortDate(iso: string): string {

  // Splits the date into year, month, and day
  const [, m, d] = iso.split('-').map(Number);

  // Returns the month name and day
  return `${MONTHS[m - 1]} ${d}`;
}

// ==============================
// Reservation data conversion
// ==============================

// Converts backend reservation data into the Trip format used by the app
const toTrip = (r: BackendReservation): Trip => {

  // Gets today's date in YYYY-MM-DD format
  const today = new Date().toISOString().slice(0, 10);

  // Checks if the return date is before today
  const finished = r.returnDate < today;

  // Determines the reservation status shown in the app
  let status: TripStatus;

  // If the reservation was cancelled
  if (r.reservationStatus === 'CANCELLED')
    status = 'Cancelled';

  // If the reservation is still waiting for confirmation
  else if (r.reservationStatus === 'PENDING')
    status = 'Pending';

  // If confirmed, checks whether the trip is completed
  else status = finished ? 'Completed' : 'Confirmed';

  // Returns the converted reservation data
  return {
    // Uses the reservation ID
    // If it is missing, creates an ID using the vehicle ID and pickup date
    id: String(
      r.reservationId ?? `${r.vehicle.vehicleId}-${r.pickupDate}`
    ),

    // Combines the vehicle make and model
    carName: `${r.vehicle.make} ${r.vehicle.model}`,

    // Formats the pickup and return dates
    dateRange: `${shortDate(r.pickupDate)} – ${shortDate(r.returnDate)}, ${r.returnDate.slice(0, 4)}`,

    // Uses the pickup location name
    // If the name is missing, uses the city instead
    location:
      r.pickupLocation?.name ??
      r.pickupLocation?.city ??
      '',

    // Sets the reservation status
    status,

    // Divides reservations into past and upcoming trips
    // Completed and cancelled reservations are classified as past
    period:
      finished || r.reservationStatus === 'CANCELLED'
        ? 'past'
        : 'upcoming',
  };
};

// ==============================
// Get my reservations
// ==============================

// Gets all reservations for a specific customer
export async function getMyReservations(
  customerId: number | string
): Promise<ApiResult<Trip[]>> {

  // Gets reservations using the customer ID
  // Saves the data separately for each customer
  const r = await cachedGet<BackendReservation[]>(
    `/api/reservations/customer/${customerId}`,
    `cache:reservations:${customerId}`
  );

  // Converts each reservation into the Trip format
  // Returns an error if the request fails
  return r.ok
    ? { ...r, data: r.data.map(toTrip) }
    : r;
}

// ==============================
// Cancel a reservation
// ==============================

// Cancels a reservation using its ID
export async function cancelReservation(
  id: string
): Promise<ApiResult<Trip>> {

  try {
    // Sends a PATCH request to cancel the reservation
    const data = await request<BackendReservation>(
      `/api/reservations/${id}/cancel`,
      {
        method: 'PATCH',
      }
    );

    // Converts the updated reservation into the Trip format
    return {
      ok: true,
      data: toTrip(data),
      fromCache: false
    };

  } catch (e) {
    // Returns an error if the cancellation fails
    return {
      ok: false,
      error: errorMessage(e)
    };
  }
}

// ==============================
// Create a new reservation
// ==============================

// Defines the information required to create a reservation
export type NewReservation = {
  customerId: number;
  vehicleId: number;
  pickupLocationId: number;
  returnLocationId: number;
  pickupDate: string;
  returnDate: string;
};

// ==============================
// Create reservation function
// ==============================

// Sends a new reservation to the backend
export async function createReservation(
  input: NewReservation
): Promise<ApiResult<Trip>> {

  try {
    // Sends a POST request to create a new reservation
    const data = await request<BackendReservation>(
      '/api/reservations',
      {
        method: 'POST',

        // Converts reservation information into JSON format
        body: JSON.stringify({

          // Customer information
          user: {
            userId: input.customerId
          },

          // Selected vehicle information
          vehicle: {
            vehicleId: input.vehicleId
          },

          // Vehicle pickup location
          pickupLocation: {
            locationId: input.pickupLocationId
          },

          // Vehicle return location
          returnLocation: {
            locationId: input.returnLocationId
          },

          // Pickup and return dates
          pickupDate: input.pickupDate,
          returnDate: input.returnDate,

          // Sets the initial reservation status to PENDING
          reservationStatus: 'PENDING',
        }),
      }
    );

    // Converts the created reservation into the Trip format
    return {
      ok: true,
      data: toTrip(data),
      fromCache: false
    };

  } catch (e) {
    // Returns an error if the reservation creation fails
    return {
      ok: false,
      error: errorMessage(e)
    };
  }
}
