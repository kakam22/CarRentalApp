import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Divider, Header, InfoRow, PrimaryButton, SectionTitle, StepIndicator } from '../components';
import { vehicleService } from '../services/vehicleService';
import { locationService } from '../services/locationService';
import { colors, radii, spacing, typography } from '../theme';
import { BackendLocation, BookingDetails, Car } from '../types';
import { computePriceBreakdown, dummyBooking } from '../data/mockCars';
import { bookingExtras, computeExtrasCost } from '../data/extras';
import { colors, spacing, typography } from '../theme';
import { BookingDetails, Car } from '../types';
import { getCars } from '../services/carService';

export const BOOKING_STEPS = ['Details', 'Payment', 'Confirm'];

export interface TripDetailsScreenProps {
  carId?: string;
  locationId?: string;
  booking?: BookingDetails;
  onBackPress?: () => void;
}

export const TripDetailsScreen: React.FC<TripDetailsScreenProps> = ({
  carId,
  locationId: propLocId,
  onBackPress,
}) => {
  const insets = useSafeAreaInsets();
  const [selectedExtras, setSelectedExtras] = useState<string[]>([]);
  const [car, setCar] = useState<Car | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    getCars()
      .then((cars) => setCar(cars.find((c) => c.id === carId) ?? cars[0] ?? null))
      .catch(() => setError(true));
  }, [carId]);

  const pickupDateStr = today.toISOString().split('T')[0];
  const returnDateStr = returnDateObj.toISOString().split('T')[0];
  const rentalDays = 3;

  useEffect(() => {
    let isMounted = true;
    async function load() {
      try {
        const [fetchedCar, fetchedLocations] = await Promise.all([
          carId ? vehicleService.getVehicleById(carId) : vehicleService.getAllVehicles().then(cars => cars[0]),
          locationService.getAllLocations().catch(() => []),
        ]);

        if (!isMounted) return;
        setCar(fetchedCar);
        setLocations(fetchedLocations);

        if (fetchedLocations.length > 0) {
          const initialLoc = propLocId
            ? fetchedLocations.find(l => String(l.locationId) === propLocId) || fetchedLocations[0]
            : fetchedLocations[0];
          setSelectedPickupLoc(initialLoc);
          setSelectedReturnLoc(initialLoc);
        }
      } catch (e) {
        console.error('Failed to load trip details:', e);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    load();
    return () => {
      isMounted = false;
    };
  }, [carId, propLocId]);

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/search');
    }
  };

  if (!car) {
    return (
      <SafeAreaView edges={['top']} style={styles.container}>
        <Header
          leftIcon={<Ionicons name="arrow-back" size={24} color={colors.textPrimary} />}
          onLeftPress={handleBack}
        />
        <Text style={{ padding: spacing.lg, color: colors.textSecondary }}>
          {error ? 'No connection and no saved data yet.' : 'Loading...'}
        </Text>
      </SafeAreaView>
    );
  }

  const breakdown = computePriceBreakdown(car.pricePerDay, booking);
  const extrasCost = computeExtrasCost(selectedExtras, breakdown.days);
  const total = breakdown.total + extrasCost;

  const handleContinue = () => {
    if (!car || !selectedPickupLoc || !selectedReturnLoc) return;

    router.push({
      pathname: '/payment',
      params: {
        carId: car.id,
        pickupLocationId: String(selectedPickupLoc.locationId),
        returnLocationId: String(selectedReturnLoc.locationId),
        pickupLocationName: `${selectedPickupLoc.name}, ${selectedPickupLoc.city}`,
        returnLocationName: `${selectedReturnLoc.name}, ${selectedReturnLoc.city}`,
        pickupDate: pickupDateStr,
        returnDate: returnDateStr,
        rentalDays: String(rentalDays),
        total: total.toFixed(2),
      },
    });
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
          <Text style={styles.loadingText}>Loading trip options...</Text>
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
      <StepIndicator steps={BOOKING_STEPS} currentStep={0} style={styles.steps} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: spacing.buttonHeight + insets.bottom + spacing.xxxl * 2 },
        ]}
      >
        <SectionTitle title="Vehicle Selected" containerStyle={styles.sectionTitle} />
        <View style={styles.carSummary}>
          <Text style={styles.carName}>{car.name}</Text>
          <Text style={styles.carSub}>{car.type} • {car.transmission} • {car.seats} Seats</Text>
        </View>

        <Divider marginVertical={spacing.md} />

        <SectionTitle title="Pickup & Return Location" containerStyle={styles.sectionTitle} />

        {locations.length > 0 ? (
          <View style={styles.locationsList}>
            {locations.map((loc) => {
              const isSelected = selectedPickupLoc?.locationId === loc.locationId;
              return (
                <Pressable
                  key={loc.locationId}
                  style={[styles.locationCard, isSelected && styles.locationCardSelected]}
                  onPress={() => {
                    setSelectedPickupLoc(loc);
                    setSelectedReturnLoc(loc);
                  }}
                >
                  <Ionicons
                    name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                    color={isSelected ? colors.primary : colors.textSecondary}
                  />
                  <View style={styles.locTextWrap}>
                    <Text style={[styles.locName, isSelected && styles.locNameSelected]}>
                      {loc.name}
                    </Text>
                    <Text style={styles.locAddr}>{loc.address}, {loc.city}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={styles.tripBlock}>
            <Text style={styles.location}>Odense Central, Denmark</Text>
          </View>
        )}

        <Divider marginVertical={spacing.md} />

        <SectionTitle title="Rental Dates" containerStyle={styles.sectionTitle} />
        <View style={styles.tripBlock}>
          <Text style={styles.label}>Pickup</Text>
          <Text style={styles.location}>
            {selectedPickupLoc?.name ?? 'Pickup Location'}
          </Text>
          <Text style={styles.dateTime}>
            {pickupDateStr} · 10:00 AM
          </Text>
        </View>

        <View style={styles.tripBlock}>
          <Text style={styles.label}>Return</Text>
          <Text style={styles.location}>
            {selectedReturnLoc?.name ?? 'Return Location'}
          </Text>
          <Text style={styles.dateTime}>
            {returnDateStr} · 10:00 AM
          </Text>
        </View>

        <Divider marginVertical={spacing.md} />

        {/* Extras - left as TODO per user request */}
        <SectionTitle title="Add Extras (Coming Soon)" containerStyle={styles.sectionTitle} />
        <View style={styles.todoBox}>
          <Text style={styles.todoText}>
            Additional add-ons (GPS, child seats, insurance) will be supported in an upcoming release.
          </Text>
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <InfoRow
          label={`Total (${rentalDays} days)`}
          value={`$${total.toFixed(2)}`}
          style={styles.totalRow}
          valueStyle={styles.totalValue}
        />
        <PrimaryButton title="Continue to Payment" onPress={handleContinue} />
      </View>
    </SafeAreaView>
  );
};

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
  },
  sectionTitle: {
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  carSummary: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radii.sm,
  },
  carName: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  carSub: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    marginTop: spacing.xxs,
  },
  locationsList: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.md,
  },
  locationCardSelected: {
    borderColor: colors.primary,
    backgroundColor: '#F0F7FF',
  },
  locTextWrap: {
    flex: 1,
  },
  locName: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
  },
  locNameSelected: {
    color: colors.primary,
  },
  locAddr: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  tripBlock: {
    marginBottom: spacing.md,
  },
  label: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.xxs,
  },
  location: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xxs,
  },
  dateTime: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  todoBox: {
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    marginBottom: spacing.lg,
  },
  todoText: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  totalRow: {
    paddingVertical: 0,
  },
  totalValue: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
});

export default TripDetailsScreen;
