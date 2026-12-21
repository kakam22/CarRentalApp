import { router, useLocalSearchParams } from 'expo-router';
import BookingConfirmationPage from '../components/BookingConfirmationPage';

// Query params arrive as string | string[]; take the first value or a fallback.
const first = (value: string | string[] | undefined, fallback: string) =>
  (Array.isArray(value) ? value[0] : value) ?? fallback;

export default function BookingConfirmationScreen() {
  const params = useLocalSearchParams();

  return (
    <BookingConfirmationPage
      vehicle={first(params.vehicle, 'Vehicle Booking')}
      pickupDate={first(params.pickupDate, 'Today, 10:00 AM')}
      pickupLocation={first(params.pickupLocation, 'Pickup Location')}
      returnDate={first(params.returnDate, 'In 3 days, 10:00 AM')}
      returnLocation={first(params.returnLocation, 'Return Location')}
      bookingId={first(params.bookingId, 'RES-PENDING')}
      receiptNo={first(params.receiptNo, '')}
      paidOn={first(params.paidOn, '')}
      paymentMethod={first(params.paymentMethod, 'Card')}
      dailyRate={Number(first(params.dailyRate, '0'))}
      rentalDays={Number(first(params.rentalDays, '0'))}
      amountPaid={Number(first(params.amountPaid, '0'))}
      onViewTrip={() => router.replace('/(tabs)/trips')}
      onDone={() => router.replace('/(tabs)/search')}
    />
  );
}
