import React, { useCallback, useEffect, useState } from 'react';
import {ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View,} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton, SegmentedControl, SyncStatusList, TripCard } from '../components';
import { useAuth } from '../context/AuthContext';
import { useSync } from '../context/SyncContext';
import { isNetworkError } from '../services/syncQueue';
import { mapReservationToTrip, reservationService } from '../services/reservationService';
import { colors, spacing, typography } from '../theme';
import { Trip, TripPeriod } from '../types';
import { fetchWithCache } from '../services/cache';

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
  const { actions, enqueue, retry, dismiss, completedCount } = useSync();
  const myActions = actions.filter((a) => a.userId === user?.userId);
  const [period, setPeriod] = useState<TripPeriod>('upcoming');
  const [trips, setTrips] = useState<Trip[]>(propTrips ?? []);
  const [loading, setLoading] = useState(!propTrips);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);  

  const loadTrips = useCallback(() => {
    const key = `trips:${user?.userId ?? 'all'}`;
    return fetchWithCache<Trip[]>(key, async () => {
      const reservations =
        user && user.userId
          ? await reservationService.getReservationsByCustomer(user.userId)
          : await reservationService.getAllReservations();
      return reservations.map(mapReservationToTrip);
    })
      .then((mapped) => {
        setTrips(mapped);
        setFailed(false);
      })
      .catch((e) => {
        console.error('Failed to load reservations:', e);
        setFailed(true);
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, [user]);

  useEffect(() => {
    if (!propTrips) {
      loadTrips();
    }
  }, [propTrips, loadTrips]);

  useEffect(() => {
    if (completedCount > 0 && !propTrips) loadTrips();
  }, [completedCount, propTrips, loadTrips]);

  const queueCancel = (reservationId: number, carName: string) =>
    enqueue({
      kind: 'cancel',
      userId: user!.userId!,
      label: `Cancel booking ${carName} (#${reservationId})`,
      reservationId,
    });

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
                if (isNetworkError(e) && user?.userId) {
                  await queueCancel(trip.reservationId!, trip.carName);
                  Alert.alert('Cancellation saved', 'There is no connection right now. The cancellation will be sent automatically.');
                  return;
                }
                Alert.alert('Error', e?.message || 'Failed to cancel reservation');
              }
            },
          },
        ]
      );
    }
  };

  const visibleTrips = trips.filter((trip) => trip.period === period);

  const cancellableTrips = trips.filter(
    (trip) => trip.period === 'upcoming' && trip.reservationId &&
      (trip.status === 'Confirmed' || trip.status === 'Pending')
  );

  const cancelAll = async () => {
    const results = await Promise.allSettled(
      cancellableTrips.map((trip) => reservationService.cancelReservation(trip.reservationId!))
    );
    const offline = results
      .map((r, i) => ({ r, trip: cancellableTrips[i] }))
      .filter(({ r }) => r.status === 'rejected' && isNetworkError(r.reason));
    if (user?.userId) {
      for (const { trip } of offline) await queueCancel(trip.reservationId!, trip.carName);
    }
    const failedCount = results.filter((r) => r.status === 'rejected').length - offline.length;
    if (offline.length > 0 && failedCount === 0) {
      Alert.alert(
        'Cancellations saved',
        `There is no connection right now. ${offline.length} cancellation(s) will be sent automatically.`
      );
    } else if (failedCount === 0) {
      Alert.alert('Bookings cancelled', 'All your upcoming bookings have been cancelled.');
    } else {
      Alert.alert(
        'Some bookings were not cancelled',
        `${failedCount} of ${results.length} could not be cancelled. Check your connection and try again.`
      );
    }
    loadTrips();
  };

  const handleCancelAll = () => {
    Alert.alert(
      'Cancel all bookings?',
      `This cancels all ${cancellableTrips.length} upcoming bookings. This cannot be undone.`,
      [
        { text: 'Keep bookings', style: 'cancel' },
        { text: 'Cancel all', style: 'destructive', onPress: cancelAll },
      ]
    );
  };

  const renderListHeader = () => (
    <View style={styles.listHeader}>
      <Text style={styles.title}>My Trips</Text>
      <SegmentedControl options={PERIOD_OPTIONS} value={period} onChange={setPeriod} />
      <SyncStatusList actions={myActions} onRetry={retry} onDismiss={dismiss} />
      {period === 'upcoming' && cancellableTrips.length > 1 ? (
        <Pressable
          onPress={handleCancelAll}
          style={styles.cancelAll}
          accessibilityRole="button"
          accessibilityLabel="Cancel all upcoming bookings"
        >
          <Text style={styles.cancelAllText}>Cancel all upcoming bookings</Text>
        </Pressable>
      ) : null}
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.empty}>
     <Text style={styles.emptyTitle}>
       <Text style={styles.emptySubtitle}>
        {failed? 'No saved trips yet. Connect once to load them.': period === 'upcoming'? 'Your booked rentals will appear here.': 'Completed and cancelled rentals will appear here.'}
       </Text>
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
  cancelAll: {
    alignSelf: 'flex-end',
    paddingVertical: spacing.xs,
  },
  cancelAllText: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.danger,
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
