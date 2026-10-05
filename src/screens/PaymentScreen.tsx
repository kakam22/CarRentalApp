import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  Divider,
  Header,
  InfoRow,
  PrimaryButton,
  SectionTitle,
  StepIndicator,
  TextField,
} from '../components';
import { computePriceBreakdown, dummyBooking, getCarById, mockCars } from '../data/mockCars';
import { bookingExtras, computeExtrasCost } from '../data/extras';
import {
  createBookingId,
  formatCardNumber,
  formatExpiry,
  PaymentForm,
  validatePayment,
} from '../services/paymentValidation';
import { colors, radii, spacing, typography } from '../theme';
import { BookingDetails } from '../types';
import { BOOKING_STEPS } from './TripDetailsScreen';

const EMPTY_FORM: PaymentForm = {
  cardNumber: '',
  cardholderName: '',
  expiry: '',
  cvv: '',
  street: '',
  city: '',
  zip: '',
};

export interface PaymentScreenProps {
  carId?: string;
  // Ids of the extras chosen on the Trip Details step.
  extras?: string[];
  booking?: BookingDetails;
  onBackPress?: () => void;
}

// Step 2 of the booking flow (wireframe page 5): card, billing address, promo code, summary.
// Nothing is charged; a valid form just leads to the confirmation page.
export const PaymentScreen: React.FC<PaymentScreenProps> = ({
  carId,
  extras = [],
  booking = dummyBooking,
  onBackPress,
}) => {
  const insets = useSafeAreaInsets();
  const [form, setForm] = useState<PaymentForm>(EMPTY_FORM);
  const [promoCode, setPromoCode] = useState('');
  const [promoMessage, setPromoMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Prices are recomputed here rather than trusting a total passed in the URL.
  const car = getCarById(carId ?? mockCars[0].id);
  const breakdown = computePriceBreakdown(car.pricePerDay, booking);
  const selectedExtras = bookingExtras.filter((extra) => extras.includes(extra.id));
  const total = breakdown.total + computeExtrasCost(extras, breakdown.days);
  const totalText = `$${total.toFixed(2)}`;

  const updateField = (field: keyof PaymentForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError(null);
  };

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else if (router.canGoBack()) {
      router.back();
    }
  };

  const handleApplyPromo = () => {
    setPromoMessage(
      promoCode.trim() ? 'Promo codes are not available yet.' : 'Please enter a code.'
    );
  };

  const handlePay = () => {
    const problem = validatePayment(form);
    if (problem) {
      setError(problem);
      return;
    }
    // replace, so the back button cannot return to a form that was already paid.
    router.replace({
      pathname: '/BookingConfirmation',
      params: {
        vehicle: car.name,
        pickupDate: `${booking.pickupDate}, ${booking.pickupTime}`,
        pickupLocation: booking.pickupLocation,
        returnDate: `${booking.returnDate}, ${booking.returnTime}`,
        returnLocation: booking.returnLocation,
        totalPaid: totalText,
        bookingId: createBookingId(),
      },
    });
  };

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <Header
        leftIcon={<Ionicons name="arrow-back" size={24} color={colors.textPrimary} />}
        onLeftPress={handleBack}
      />
      <StepIndicator steps={BOOKING_STEPS} currentStep={1} style={styles.steps} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: spacing.buttonHeight + insets.bottom + spacing.xxxl },
          ]}
        >
          <SectionTitle title="Payment Method" containerStyle={styles.sectionTitle} />
          <View style={styles.fields}>
            <TextField
              placeholder="Card number"
              value={form.cardNumber}
              onChangeText={(text) => updateField('cardNumber', formatCardNumber(text))}
              keyboardType="number-pad"
              autoComplete="cc-number"
              maxLength={19}
            />
            <TextField
              placeholder="Cardholder name"
              value={form.cardholderName}
              onChangeText={(text) => updateField('cardholderName', text)}
              autoCapitalize="words"
              autoComplete="name"
            />
            <View style={styles.row}>
              <TextField
                placeholder="MM / YY"
                value={form.expiry}
                onChangeText={(text) => updateField('expiry', formatExpiry(text))}
                keyboardType="number-pad"
                maxLength={5}
                style={styles.half}
              />
              <TextField
                placeholder="CVV"
                value={form.cvv}
                onChangeText={(text) => updateField('cvv', text.replace(/\D/g, ''))}
                keyboardType="number-pad"
                maxLength={4}
                secureTextEntry
                style={styles.half}
              />
            </View>
          </View>

          <Divider marginVertical={spacing.lg} />

          <SectionTitle title="Billing Address" containerStyle={styles.sectionTitle} />
          <View style={styles.fields}>
            <TextField
              placeholder="Street address"
              value={form.street}
              onChangeText={(text) => updateField('street', text)}
              autoComplete="street-address"
            />
            <View style={styles.row}>
              <TextField
                placeholder="City"
                value={form.city}
                onChangeText={(text) => updateField('city', text)}
                style={styles.half}
              />
              <TextField
                placeholder="ZIP code"
                value={form.zip}
                onChangeText={(text) => updateField('zip', text)}
                keyboardType="number-pad"
                autoComplete="postal-code"
                style={styles.half}
              />
            </View>
          </View>

          <Divider marginVertical={spacing.lg} />

          <SectionTitle title="Promo Code" containerStyle={styles.sectionTitle} />
          <View style={styles.row}>
            <TextField
              placeholder="Enter code"
              value={promoCode}
              onChangeText={(text) => {
                setPromoCode(text);
                setPromoMessage(null);
              }}
              autoCapitalize="characters"
              style={styles.flex}
            />
            <Pressable
              onPress={handleApplyPromo}
              style={({ pressed }) => [styles.applyButton, pressed && styles.pressed]}
            >
              <Text style={styles.applyText}>Apply</Text>
            </Pressable>
          </View>
          {promoMessage && <Text style={styles.helperText}>{promoMessage}</Text>}

          <Divider marginVertical={spacing.lg} />

          <SectionTitle title="Order Summary" containerStyle={styles.sectionTitle} />
          <InfoRow
            label={`${car.name} × ${breakdown.days} days`}
            value={`$${breakdown.subtotal.toFixed(2)}`}
          />
          {selectedExtras.map((extra) => (
            <InfoRow
              key={extra.id}
              label={`${extra.shortName} × ${breakdown.days} days`}
              value={`$${(extra.pricePerDay * breakdown.days).toFixed(2)}`}
            />
          ))}
          <InfoRow label="Taxes & fees" value={`$${breakdown.taxesAndFees.toFixed(2)}`} />
          <Divider marginVertical={spacing.sm} color={colors.border} />
          <InfoRow label="Total" value={totalText} isBold />

          {error && <Text style={styles.error}>{error}</Text>}
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <PrimaryButton title={`Pay ${totalText}`} onPress={handlePay} />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  steps: {
    marginTop: -spacing.xl,
    marginBottom: spacing.sm,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
  },
  sectionTitle: {
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  fields: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  half: {
    flex: 1,
    // Inputs have an intrinsic width on web; without these they overflow the row.
    flexBasis: 0,
    minWidth: 0,
  },
  applyButton: {
    height: 48,
    paddingHorizontal: spacing.xxl,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyText: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.medium,
    color: colors.textLight,
  },
  pressed: {
    opacity: 0.85,
  },
  helperText: {
    marginTop: spacing.sm,
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  error: {
    marginTop: spacing.lg,
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.sm,
    color: '#C62828',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.tabBorder,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.lg,
  },
});

export default PaymentScreen;
