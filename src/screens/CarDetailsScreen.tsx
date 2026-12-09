import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getCars } from '../services/carService';
import { BookingDetails, Car } from '../types';
import { ScrollView, StyleSheet, Text, View,} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {Feather, Ionicons, MaterialCommunityIcons,} from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import {Divider, FeatureRow,Header,ImagePlaceholder, InfoRow, PrimaryButton, SectionTitle, SpecItem,} from '../components';
import { vehicleService } from '../services/vehicleService';
import { locationService } from '../services/locationService';
import { colors, radii, spacing, typography } from '../theme';
import { BackendLocation, BookingDetails, Car } from '../types';
import { Divider, FeatureRow, Header, ImagePlaceholder, InfoRow, PrimaryButton, SectionTitle, SpecItem,} from '../components';
import { computePriceBreakdown, dummyBooking } from '../data/mockCars';
import { colors, radii, spacing, typography } from '../theme';


export interface CarDetailsScreenProps {
  carId?: string;
  car?: Car;
  booking?: BookingDetails;
  onBookPress?: () => void;
  onBackPress?: () => void;
}

export const CarDetailsScreen: React.FC<CarDetailsScreenProps> = ({
  carId: propCarId,
  car: propCar,
  booking: propBooking,
  onBookPress,
  onBackPress,
}) => {
   const searchParams = useLocalSearchParams<{ carId?: string }>();
  const insets = useSafeAreaInsets();

  const activeCarId = propCarId ?? searchParams.carId ?? '1';
  const [car, setCar] = useState<Car | null>(propCar ?? null);
  const [location, setLocation] = useState<BackendLocation | null>(null);
  const [loading, setLoading] = useState(!propCar);

  useEffect(() => {
    let isMounted = true;
    async function fetchCarDetails() {
      try {
        const fetchedCar = await vehicleService.getVehicleById(activeCarId);
        if (isMounted) {
          setCar(fetchedCar);
        }
        // Fetch locations to display actual location
        const locations = await locationService.getAllLocations().catch(() => []);
        if (isMounted && locations.length > 0) {
          setLocation(locations[0]);
        }
      } catch (err) {
        console.error('Failed to load car details:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    if (!propCar) {
      fetchCarDetails();
    }
    return () => {
      isMounted = false;
    };
  }, [activeCarId, propCar]);
  const [car, setCar] = useState<Car | null>(null);
  const [error, setError] = useState(false);

  const activeCarId = propCarId ?? searchParams.carId;

  useEffect(() => {
    getCars()
      .then((cars) => setCar(cars.find((c) => c.id === activeCarId) ?? cars[0] ?? null))
      .catch(() => setError(true));
  }, [activeCarId]);

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/search');
    }
  };

  // Show a message until the car is loaded (or if nothing is saved and we are offline)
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

  const handleBookNow = () => {
    if (onBookPress) {
      onBookPress();
      return;
    }
    if (!car) return;
    router.push({
      pathname: '/trip-details',
      params: {
        carId: car.id,
        locationId: location ? String(location.locationId) : undefined,
      },
    });
  };
    router.push({ pathname: '/trip-details', params: { carId: car.id } });
  };  

  if (loading || !car) {
    return (
      <SafeAreaView edges={['top']} style={styles.container}>
        <Header
          leftIcon={<Ionicons name="arrow-back" size={24} color={colors.textPrimary} />}
          onLeftPress={handleBack}
        />
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading vehicle details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Calculate pricing (default 3 days for trip estimate)
  const days = propBooking?.days ?? 3;
  const taxesAndFees = 18.5;
  const subtotal = car.pricePerDay * days;
  const total = subtotal + taxesAndFees;

  const locName = location
    ? `${location.name}, ${location.city}`
    : 'Airport Terminal 1';

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      {/* Header with back arrow */}
      <Header
        leftIcon={<Ionicons name="arrow-back" size={24} color={colors.textPrimary} />}
        onLeftPress={handleBack}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: spacing.buttonHeight + insets.bottom + spacing.xxxl },
        ]}
      >
        {/* Large Rounded Image Placeholder */}
        <View style={styles.imageContainer}>
          <ImagePlaceholder
            height={spacing.detailsImageHeight}
            borderRadius={radii.card}
            backgroundColor={colors.surface}
            text="IMG"
            textColor={colors.textSecondary}
          />
        </View>

        {/* Title & Reviews Row */}
        <View style={styles.titleSection}>
          <View style={styles.titleLeft}>
            <Text style={styles.carName}>{car.name}</Text>
            <Text style={styles.carType}>{car.type} • {car.licensePlate}</Text>
          </View>
          <View style={styles.ratingRight}>
            <Text style={styles.reviewsText}>
              ★ {car.rating.toFixed(1)} ({car.reviewCount} reviews)
            </Text>
          </View>
        </View>

        <Divider marginVertical={spacing.lg} />

        {/* Specs Row: 4 evenly spaced items */}
        <View style={styles.specsRow}>
          <SpecItem
            icon={<Ionicons name="grid-outline" size={20} color={colors.textPrimary} />}
            label={`${car.seats} seats`}
          />
          <SpecItem
            icon={<Ionicons name="settings-sharp" size={20} color={colors.textSecondary} />}
            label={car.transmission}
          />
          <SpecItem
            icon={<MaterialCommunityIcons name="gas-station" size={22} color={colors.gasIcon} />}
            label={car.fuel}
          />
          <SpecItem
            icon={<Feather name="square" size={20} color={colors.textSecondary} />}
            label={`${car.bags} bags`}
          />
        </View>

        <Divider marginVertical={spacing.lg} />

        {/* Pickup / Return (Two columns) */}
        <View style={styles.rentalInfoRow}>
          <View style={styles.rentalColumn}>
            <Text style={styles.rentalLabel}>Pickup</Text>
            <Text style={styles.rentalLocation}>{locName}</Text>
            <Text style={styles.rentalDateTime}>
              {propBooking?.pickupDate ?? 'Today'}, 10:00 AM
            </Text>
          </View>

          <View style={styles.rentalColumn}>
            <Text style={styles.rentalLabel}>Return</Text>
            <Text style={styles.rentalLocation}>{locName}</Text>
            <Text style={styles.rentalDateTime}>
              {propBooking?.returnDate ?? 'In 3 days'}, 10:00 AM
            </Text>
          </View>
        </View>

        <Divider marginVertical={spacing.lg} />

        {/* Price Breakdown */}
        <View style={styles.priceBreakdownSection}>
          <SectionTitle title="Price Breakdown" />
          <InfoRow
            label="Daily rate"
            value={`$${car.pricePerDay.toFixed(2)}`}
          />
          <InfoRow
            label={`${days} days subtotal`}
            value={`$${subtotal.toFixed(2)}`}
          />
          <InfoRow
            label="Taxes & fees"
            value={`$${taxesAndFees.toFixed(2)}`}
          />

          <Divider marginVertical={spacing.md} />

          <InfoRow
            label="Total"
            value={`$${total.toFixed(2)}`}
            isBold
            style={styles.totalRow}
          />
        </View>

        {/* Features Section */}
        <View style={styles.featuresSection}>
          <SectionTitle title="Features" />
          {car.features.map((feature, index) => (
            <FeatureRow key={`${feature}-${index}`} text={feature} />
          ))}
        </View>
      </ScrollView>

      {/* Sticky Bottom Bar */}
      <View
        style={[
          styles.stickyBottomBar,
          { paddingBottom: Math.max(insets.bottom, spacing.md) },
        ]}
      >
        <PrimaryButton title="Book Now" onPress={handleBookNow} />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centerContainer: {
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
  scrollContent: {
    paddingHorizontal: spacing.lg,
  },
  imageContainer: {
    marginBottom: spacing.lg,
  },
  titleSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleLeft: {
    flex: 1,
  },
  carName: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.title,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xxs,
  },
  carType: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  ratingRight: {
    alignItems: 'flex-end',
    marginTop: spacing.xxs,
  },
  reviewsText: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  specsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rentalInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rentalColumn: {
    flex: 1,
  },
  rentalLabel: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xxs,
  },
  rentalLocation: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    marginBottom: spacing.xxs,
  },
  rentalDateTime: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  priceBreakdownSection: {
    marginBottom: spacing.md,
  },
  totalRow: {
    marginTop: spacing.xs,
  },
  featuresSection: {
    marginBottom: spacing.xl,
  },
  stickyBottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
});

export default CarDetailsScreen;
