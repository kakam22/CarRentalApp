import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Divider, Header, InfoRow, PrimaryButton, SectionTitle, StepIndicator } from '../components';
import { useAuth } from '../context/AuthContext';
import { vehicleService } from '../services/vehicleService';
import { reservationService } from '../services/reservationService';
import { rentalService } from '../services/rentalService';
import { paymentService } from '../services/paymentService';
import { BOOKING_STEPS } from '../screens/TripDetailsScreen';
import { colors, radii, spacing, typography } from '../theme';
import { Car } from '../types';

export default function PaymentScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const params = useLocalSearchParams<{
    carId?: string;
    pickupLocationId?: string;
    returnLocationId?: string;
    pickupLocationName?: string;
    returnLocationName?: string;
    pickupDate?: string;
    returnDate?: string;
    rentalDays?: string;
    total?: string;
  }>();

  const [car, setCar] = useState<Car | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form fields
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [zipCode, setZipCode] = useState('');

  const carId = params.carId ?? '1';
  const pickupLocationId = Number(params.pickupLocationId ?? '1');
  const returnLocationId = Number(params.returnLocationId ?? '1');
  const pickupLocationName = params.pickupLocationName ?? 'Odense Central, Denmark';
  const returnLocationName = params.returnLocationName ?? 'Odense Central, Denmark';

  // Default dates in YYYY-MM-DD, worked out once on mount so they stay stable across re-renders
  const [defaultDates] = useState(() => {
    const now = Date.now();
    const toDay = (ms: number) => new Date(ms).toISOString().split('T')[0];
    return { today: toDay(now), threeDaysLater: toDay(now + 3 * 24 * 60 * 60 * 1000) };
  });
  const pickupDate = params.pickupDate ?? defaultDates.today;
  const returnDate = params.returnDate ?? defaultDates.threeDaysLater;
  const rentalDays = Number(params.rentalDays ?? '3');

  useEffect(() => {
    let isMounted = true;
    async function loadCar() {
      try {
        const fetchedCar = await vehicleService.getVehicleById(carId);
        if (isMounted) setCar(fetchedCar);
      } catch (e) {
        console.error('Failed to load vehicle:', e);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadCar();
    return () => {
      isMounted = false;
    };
  }, [carId]);

  const taxesAndFees = 18.5;
  const dailyRate = car ? car.pricePerDay : 0;
  const subtotal = dailyRate * rentalDays;
  const totalAmount = params.total ?? (subtotal + taxesAndFees).toFixed(2);

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/search');
  };

  const handlePay = async () => {
    // Check if user is logged in or browsing as guest
    if (!user || user.isGuest || !user.userId) {
      Alert.alert(
        'Account Required',
        'Please log in or create an account before completing your payment.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Log In',
            onPress: () => router.push('/'),
          },
          {
            text: 'Sign Up',
            onPress: () => router.push('/sign-up'),
          },
        ]
      );
      return;
    }

    if (!car) return;

    setSubmitting(true);
    try {
      // 1. Create reservation
      const reservation = await reservationService.createReservation({
        user: { userId: user.userId },
        vehicle: { vehicleId: car.vehicleId ?? Number(car.id) },
        pickupLocation: { locationId: pickupLocationId },
        returnLocation: { locationId: returnLocationId },
        pickupDate,
        returnDate,
      });

      if (!reservation.reservationId) {
        throw new Error('Reservation was created but did not return a valid reservationId.');
      }

      // 2. Confirm reservation
      await reservationService.confirmReservation(reservation.reservationId);

      // 3. Create rental
      const rental = await rentalService.createRental(reservation.reservationId);

      if (!rental.rentalId) {
        throw new Error('Rental was created but did not return a valid rentalId.');
      }

      // 4. Create payment
      const payment = await paymentService.createPayment(rental.rentalId, {
        method: 'CREDIT_CARD',
      });

      // 5. Process payment
      if (payment.paymentId) {
        await paymentService.processPayment(payment.paymentId);
      }

      // 6. Navigate to confirmation with live data
      router.replace({
        pathname: '/BookingConfirmation',
        params: {
          vehicle: car.name,
          pickupDate: `${pickupDate}, 10:00 AM`,
          pickupLocation: pickupLocationName,
          returnDate: `${returnDate}, 10:00 AM`,
          returnLocation: returnLocationName,
          totalPaid: `$${totalAmount}`,
          bookingId: `RES-${reservation.reservationId}`,
        },
      });
    } catch (error: any) {
      console.error('Booking failed:', error);
      if (error?.status === 409) {
        Alert.alert('Car not available', 'This car has just been booked. Please choose another car.', [
          { text: 'Find another car', onPress: () => router.replace('/(tabs)/search') },
        ]);
        return;
      }
      Alert.alert(
        'Booking Failed',
        error?.message || 'Could not complete your reservation. Please verify backend connection and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !car) {
    return (
      <SafeAreaView edges={['top']} style={styles.container}>
        <Header
          leftIcon={<Ionicons name="arrow-back" size={24} color={colors.textPrimary} />}
          onLeftPress={handleBack}
        />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Preparing checkout...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <Header
        leftIcon={<Ionicons name="arrow-back" size={24} color={colors.textPrimary} />}
        onLeftPress={handleBack}
      />
      <StepIndicator steps={BOOKING_STEPS} currentStep={1} style={styles.steps} />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {(!user || user.isGuest) && (
          <View style={styles.authBanner}>
            <Ionicons name="information-circle-outline" size={22} color={colors.primary} />
            <View style={styles.authBannerContent}>
              <Text style={styles.authBannerTitle}>Browsing as Guest</Text>
              <Text style={styles.authBannerSub}>
                You will be prompted to log in or register before completing the payment.
              </Text>
            </View>
          </View>
        )}

        <SectionTitle title="Payment Method" />
        <TextInput
          placeholder="Card number"
          placeholderTextColor={colors.textSecondary}
          style={styles.input}
          keyboardType="numeric"
          value={cardNumber}
          onChangeText={setCardNumber}
        />
        <TextInput
          placeholder="Cardholder name"
          placeholderTextColor={colors.textSecondary}
          style={styles.input}
          value={cardHolder}
          onChangeText={setCardHolder}
        />
        <View style={styles.row}>
          <TextInput
            placeholder="MM / YY"
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, styles.half]}
            value={expiry}
            onChangeText={setExpiry}
          />
          <TextInput
            placeholder="CVV"
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, styles.half]}
            keyboardType="numeric"
            secureTextEntry
            value={cvv}
            onChangeText={setCvv}
          />
        </View>

        <Divider marginVertical={spacing.md} />

        <SectionTitle title="Billing Address" />
        <TextInput
          placeholder="Street address"
          placeholderTextColor={colors.textSecondary}
          style={styles.input}
          value={street}
          onChangeText={setStreet}
        />
        <View style={styles.row}>
          <TextInput
            placeholder="City"
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, styles.half]}
            value={city}
            onChangeText={setCity}
          />
          <TextInput
            placeholder="ZIP code"
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, styles.half]}
            value={zipCode}
            onChangeText={setZipCode}
          />
        </View>

        <Divider marginVertical={spacing.md} />

        <SectionTitle title="Order Summary" />
        <InfoRow
          label={`${car.name} × ${rentalDays} days`}
          value={`$${subtotal.toFixed(2)}`}
        />
        <InfoRow label="Taxes & fees" value={`$${taxesAndFees.toFixed(2)}`} />
        <Divider marginVertical={spacing.sm} />
        <InfoRow label="Total" value={`$${totalAmount}`} isBold />
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <PrimaryButton
          title={submitting ? 'Processing Payment...' : `Pay $${totalAmount}`}
          onPress={handlePay}
          disabled={submitting}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: spacing.md,
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
  },
  steps: {
    marginTop: -spacing.xl,
    marginBottom: spacing.sm,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  authBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EBF5FF',
    padding: spacing.md,
    borderRadius: radii.sm,
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  authBannerContent: {
    flex: 1,
  },
  authBannerTitle: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  authBannerSub: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  half: {
    flex: 1,
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginBottom: spacing.md,
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.md,
    color: colors.textPrimary,
  },
  bottomBar: {
    paddingTop: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.tabBorder,
  },
});
