import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton, SegmentedControl, TripCard } from '../components';
import { useAuth } from '../context/AuthContext';
import { mapReservationToTrip, reservationService } from '../services/reservationService';
import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton, SegmentedControl, TripCard } from '../components';
import { colors, spacing, typography } from '../theme';
import { Trip, TripPeriod } from '../types';
import { getTrips } from '../services/tripService';

export interface TripsScreenProps {
  trips?: Trip[];
  onSelectTrip?: (tripId: string) => void;
  onBrowseCars?: () => void;
}

const PERIOD_OPTIONS: { value: TripPeriod; label: string }[] = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
];

export const TripsScreen: React.FC<TripsScreenProps> = ({
  trips: propTrips,
  onSelectTrip,
  onBrowseCars,
}) => {
  const { user } = useAuth();
  const [period, setPeriod] = useState<TripPeriod>('upcoming');
  const [trips, setTrips] = useState<Trip[]>(propTrips ?? []);
  const [loading, setLoading] = useState(!propTrips);
  const [refreshing, setRefreshing] = useState(false);

  const loadTrips = useCallback(async () => {
    try {
      let reservations = [];
      if (user && user.userId) {
        reservations = await reservationService.getReservationsByCustomer(user.userId);
      } else {
        // Fallback to all reservations in backend
        reservations = await reservationService.getAllReservations();
      }
      const mapped = reservations.map(mapReservationToTrip);
      setTrips(mapped);
    } catch (e) {
      console.error('Failed to load reservations:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    if (!propTrips) {
      loadTrips();
    }
  }, [propTrips, loadTrips]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadTrips();
  }, [loadTrips]);

  const handleTripPress = (tripId: string) => {
    if (onSelectTrip) {
      onSelectTrip(tripId);
      return;
    }

    const trip = trips.find((t) => t.id === tripId);
    if (!trip || !trip.reservationId) return;

    if (trip.status === 'Confirmed' || trip.status === 'Pending') {
      Alert.alert(
        'Reservation Options',
        `Reservation #${trip.reservationId} for ${trip.carName}`,
        [
          { text: 'Close', style: 'cancel' },
          {
            text: 'Cancel Reservation',
            style: 'destructive',
            onPress: async () => {
              try {
                await reservationService.cancelReservation(trip.reservationId!);
                Alert.alert('Success', 'Reservation cancelled.');
                loadTrips();
              } catch (e: any) {
                Alert.alert('Error', e?.message || 'Failed to cancel reservation');
              }
            },
          },
        ]
      );
    }
  };
  
const [trips, setTrips] = useState<Trip[]>([]);
const [error, setError] = useState(false);
useEffect(() => { getTrips().then(setTrips).catch(() => setError(true)); }, []);

  const visibleTrips = trips.filter((trip) => trip.period === period);

  const renderListHeader = () => (
    <View style={styles.listHeader}>
      <Text style={styles.title}>My Trips</Text>
      <SegmentedControl options={PERIOD_OPTIONS} value={period} onChange={setPeriod} />
    </View>
  );

if (error) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>No connection</Text>
      <Text style={styles.emptySubtitle}>No saved trips yet. Connect once to load them.</Text>
    </View>
  );
}

  const renderEmpty = () => (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>
        {period === 'upcoming' ? 'No upcoming trips' : 'No past trips'}
      </Text>
      <Text style={styles.emptySubtitle}>
        {period === 'upcoming'
          ? 'Your booked rentals will appear here.'
          : 'Completed and cancelled rentals will appear here.'}
      </Text>
      {period === 'upcoming' && onBrowseCars ? (
        <PrimaryButton title="Browse cars" onPress={onBrowseCars} style={styles.emptyButton} />
      ) : null}
    </View>
  );



  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading trips from server...</Text>
        </View>
      ) : (
        <FlatList
          data={visibleTrips}
          keyExtractor={(item: Trip) => item.id}
          renderItem={({ item }: { item: Trip }) => (
            <TripCard trip={item} onPress={handleTripPress} />
          )}
          ListHeaderComponent={renderListHeader}
          ListEmptyComponent={renderEmpty}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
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
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  listHeader: {
    paddingTop: spacing.lg,
    marginBottom: spacing.xl,
    gap: spacing.lg,
  },
  title: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.title,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  empty: {
    alignItems: 'center',
    paddingTop: spacing.xxxl,
    paddingHorizontal: spacing.xxl,
  },
  emptyTitle: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  emptySubtitle: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  emptyButton: {
    width: undefined,
    alignSelf: 'center',
    marginTop: spacing.xl,
    paddingHorizontal: spacing.xxxl,
  },
});

export default TripsScreen;
