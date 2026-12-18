import React, { useCallback, useEffect, useState } from 'react';
import {ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View,} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { FilterChip, CarCard, Header, ImagePlaceholder, SearchBar,} from '../components';
import { vehicleService } from '../services/vehicleService';
import { locationService } from '../services/locationService';
import { colors, radii, spacing, typography } from '../theme';
import { BackendLocation, Car } from '../types';

export interface SearchScreenProps {
  userName?: string;
  cars?: Car[];
  onSelectCar?: (carId: string) => void;
  onSearchPress?: () => void;
  onFilterPress?: () => void;
  onMenuPress?: () => void;
  onHeaderRightPress?: () => void;
}

const FILTER_OPTIONS = ['All', 'Economy', 'SUV', 'Luxury', 'Electric', 'Van'];

export const SearchScreen: React.FC<SearchScreenProps> = ({
  userName = 'User Name',
  cars: propCars,
  onSelectCar,
  onSearchPress,
  onFilterPress,
  onMenuPress,
  onHeaderRightPress,
}) => {
  const [cars, setCars] = useState<Car[]>(propCars ?? []);
  const [locations, setLocations] = useState<BackendLocation[]>([]);
  const [loading, setLoading] = useState(!propCars);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [failed, setFailed] = useState(false);
  // NFR-K1: true when the list on screen is the saved copy (offline)
  const [fromCache, setFromCache] = useState(false);

  // State is only set inside the promise callbacks, once the request has finished,
  // so calling this from useEffect does not trigger a synchronous re-render.
  const loadData = useCallback(
    () =>
      Promise.all([
        vehicleService.getAllVehiclesWithMeta(),
        locationService.getAllLocations().catch(() => [] as BackendLocation[]),
      ])
        .then(([carsResult, fetchedLocations]) => {
          setCars(carsResult.data);
          setFromCache(carsResult.fromCache);
          setLocations(fetchedLocations);
          setFailed(false);
        })
        .catch((e) => {
          console.error('Failed to fetch data from backend:', e);
          setFromCache(false);
          setFailed(true);
        })
        .finally(() => {
          setLoading(false);
          setRefreshing(false);
        }),
    []
  );

  useEffect(() => {
    if (!propCars) {
      loadData();
    }
  }, [propCars, loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const handleCarPress = (carId: string) => {
    if (onSelectCar) {
      onSelectCar(carId);
      return;
    }
    router.push({ pathname: '/car-details', params: { carId } });
  };

  const handleFilterToggle = (filter: string) => {
    setSelectedFilter(filter);
  };

  // Filter cars based on selected category and search query
  const filteredCars = cars.filter((car) => {
    const matchesFilter =
      selectedFilter === 'All' ||
      car.type.toLowerCase() === selectedFilter.toLowerCase();

    const matchesSearch =
      searchQuery.trim() === '' ||
      car.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      car.type.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  const locationSubtitle =
    locations.length > 0
      ? locations.map((loc) => loc.city).filter((v, i, a) => a.indexOf(v) === i).join(' • ')
      : 'Anywhere • Anytime';

  const renderListHeader = () => (
    <View style={styles.listHeaderContainer}>
      {/* Hero Section */}
      <View style={styles.heroWrapper}>
        <ImagePlaceholder
          height={spacing.heroHeight}
          borderRadius={radii.none}
          backgroundColor={colors.heroSurface}
          text="IMG"
          textColor={colors.textSecondary}
        />

        {/* Hero Text Overlay */}
        <View style={styles.heroTextOverlay}>
          <Text style={styles.heroGreeting}>Hello, {userName}</Text>
          <Text style={styles.heroSubtitle}>{"What's your next destination?"}</Text>
        </View>
      </View>

      {/* Floating Search Bar */}
      <View style={styles.searchBarWrapper}>
        <SearchBar
          title="Search vehicles"
          subtitle={locationSubtitle}
          onPress={onSearchPress ?? (() => {})}
          onFilterPress={onFilterPress ?? (() => {})}
        />
      </View>

      {/* Filter Chips Horizontal Row */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterChipsScroll}
        style={styles.filterChipsContainer}
      >
        {FILTER_OPTIONS.map((filter) => {
          const isSelected = selectedFilter === filter;
          return (
            <FilterChip
              key={filter}
              label={filter}
              selected={isSelected}
              onPress={() => handleFilterToggle(filter)}
              style={styles.chipItem}
            />
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      {/* Screen Header */}
      <Header
        title="CarRental"
        leftIcon={<Ionicons name="menu-outline" size={26} color={colors.textPrimary} />}
        onLeftPress={onMenuPress ?? (() => {})}
        rightIcon={
          <Ionicons name="refresh-outline" size={24} color={colors.textPrimary} />
        }
        onRightPress={loadData}
      />

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading vehicles from server...</Text>
        </View>
      ) : (
        <>
          {/* NFR-K1: shown when the list comes from the saved copy */}
          {fromCache && (
            <Text style={styles.offlineBanner}>Offline – showing saved data</Text>
          )}
          <FlatList
            data={filteredCars}
            keyExtractor={(item: Car) => item.id}
            renderItem={({ item }: { item: Car }) => (
              <CarCard car={item} onPress={handleCarPress} />
            )}
            ListHeaderComponent={renderListHeader}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}> {failed ? 'No connection and no saved data yet.' : 'No vehicles available.'}</Text>
                {failed && (
                  <Pressable onPress={onRefresh}>
                    <Text style={styles.retryText}>Try again</Text>
                  </Pressable>
                )}
              </View>
            }
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          />
        </>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listHeaderContainer: {
    marginBottom: spacing.md,
  },
  heroWrapper: {
    position: 'relative',
    width: '100%',
    height: spacing.heroHeight,
    overflow: 'hidden',
  },
  heroTextOverlay: {
    position: 'absolute',
    bottom: 44,
    left: spacing.lg,
    right: spacing.lg,
  },
  heroGreeting: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.heroTitle,
    fontWeight: typography.weights.bold,
    color: colors.textLight,
    marginBottom: spacing.xxs,
  },
  heroSubtitle: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.md,
    color: colors.textLight,
    opacity: 0.85,
  },
  searchBarWrapper: {
    marginTop: -28,
    zIndex: 10,
  },
  filterChipsContainer: {
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
  },
  filterChipsScroll: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  chipItem: {
    marginRight: spacing.xs,
  },
  scrollContent: {
    paddingBottom: spacing.xxxl,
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
  emptyContainer: {
    padding: spacing.xxl,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
  },
  offlineBanner: {
    backgroundColor: colors.heroSurface,
    color: colors.textPrimary,
    textAlign: 'center',
    paddingVertical: spacing.xs,
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.md,
  },
  retryText: {
    marginTop: spacing.sm,
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.md,
    color: colors.textPrimary,
    textDecorationLine: 'underline',
  },
});

export default SearchScreen;