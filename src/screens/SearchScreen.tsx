
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  CarCard,
  FilterChip,
  Header,
  ImagePlaceholder,
  SearchBar,
} from '../components';
import { getVehicles } from '../services/api';
import { colors, radii, spacing, typography } from '../theme';
import { Car } from '../types';

// ==============================
// Screen props
// ==============================

// Defines the optional properties and functions for this screen
export interface SearchScreenProps {
  userName?: string;
  onSelectCar?: (carId: string) => void;
  onSearchPress?: () => void;
  onFilterPress?: () => void;
  onMenuPress?: () => void;
  onHeaderRightPress?: () => void;
}

// Available filter options
const FILTER_OPTIONS = ['Price', 'Car Type', 'Transmission', 'Seats'];

// ==============================
// Search Screen
// ==============================

export const SearchScreen: React.FC<SearchScreenProps> = ({
  userName = 'User Name',
  onSelectCar,
  onSearchPress,
  onFilterPress,
  onMenuPress,
  onHeaderRightPress,
}) => {

  // Stores the currently selected filter
  const [selectedFilter, setSelectedFilter] = useState<string | null>(null);

  // Stores vehicle data and screen states
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fromCache, setFromCache] = useState(false);

  // ==============================
  // Load vehicle data
  // ==============================

  // Gets vehicle data from the backend
  const loadCars = useCallback(async () => {
    setLoading(true);

    const result = await getVehicles();

    // Updates the screen when data is received successfully
    if (result.ok) {
      setCars(result.data);
      setFromCache(result.fromCache);
      setError(null);
    } else {
      // Saves the error message if the request fails
      setError(result.error);
    }

    // Finishes the loading state
    setLoading(false);
  }, []);

  // Loads vehicle data when the screen is first opened
  useEffect(() => {
    loadCars();
  }, [loadCars]);

  // ==============================
  // Handle car selection
  // ==============================

  // Opens the selected car's detail screen
  const handleCarPress = (carId: string) => {
    // Uses the custom function if it is provided
    if (onSelectCar) {
      onSelectCar(carId);
      return;
    }

    // Otherwise, navigates to the car details screen
    router.push({ pathname: '/car-details', params: { carId } });
  };

  // ==============================
  // Handle filter selection
  // ==============================

  // Selects or deselects a filter when pressed
  const handleFilterToggle = (filter: string) => {
    setSelectedFilter((prev) => (prev === filter ? null : filter));
  };

  // ==============================
  // List header section
  // ==============================

  // Creates the header displayed above the vehicle list
  const renderListHeader = () => (
    <View style={styles.listHeaderContainer}>

      {/* Main banner with greeting */}
      <View style={styles.heroWrapper}>
        <ImagePlaceholder
          height={spacing.heroHeight}
          borderRadius={radii.none}
          backgroundColor={colors.heroSurface}
          text="IMG"
          textColor={colors.textSecondary}
        />

        {/* Displays the user's name and greeting */}
        <View style={styles.heroTextOverlay}>
          <Text style={styles.heroGreeting}>Hello, {userName}</Text>
          <Text style={styles.heroSubtitle}>{"What's your next destination?"}</Text>
        </View>
      </View>

      {/* Search bar for destinations and filters */}
      <View style={styles.searchBarWrapper}>
        <SearchBar
          title="Search for destinations?"
          subtitle="Anywhere • Anytime"
          onPress={onSearchPress ?? (() => console.log('Search pressed'))}
          onFilterPress={onFilterPress ?? (() => console.log('Filter pressed'))}
        />
      </View>

      {/* Horizontal list of filter options */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterChipsScroll}
        style={styles.filterChipsContainer}
      >
        {FILTER_OPTIONS.map((filter) => {
          // Checks whether the current filter is selected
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

  // ==============================
  // Main screen layout
  // ==============================

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>

      {/* Screen header with menu and action buttons */}
      <Header
        title="CarRental"
        leftIcon={<Ionicons name="menu-outline" size={26} color={colors.textPrimary} />}
        onLeftPress={onMenuPress ?? (() => console.log('Menu opened'))}
        rightIcon={
          <Ionicons name="add-circle-outline" size={26} color={colors.textPrimary} />
        }
        onRightPress={onHeaderRightPress ?? (() => console.log('Header action pressed'))}
      />

      {/* Shows a message when saved data is used offline */}
      {fromCache && (
        <Text style={styles.offlineBanner}>Offline – showing saved data</Text>
      )}

      {/* Displays the vehicle list in a scrollable layout */}
      <FlatList
        data={cars}
        keyExtractor={(item: Car) => item.id}
        renderItem={({ item }: { item: Car }) => (
          <CarCard car={item} onPress={handleCarPress} />
        )}

        // Displays the banner, search bar, and filters above the list
        ListHeaderComponent={renderListHeader}

        // Displays loading, error, or empty states when there are no cars
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator style={styles.stateBox} color={colors.textPrimary} />
          ) : (
            <View style={styles.stateBox}>
              <Text style={styles.stateText}>
                {error ? `Could not load cars: ${error}` : 'No cars available'}
              </Text>

              {/* Allows the user to retry loading vehicle data */}
              {error && (
                <Pressable onPress={loadCars}>
                  <Text style={styles.retryText}>Try again</Text>
                </Pressable>
              )}
            </View>
          )
        }
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

// ==============================
// Screen styles
// ==============================

// Defines the layout, colors, spacing, and text styles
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
  offlineBanner: {
    backgroundColor: colors.heroSurface,
    color: colors.textPrimary,
    textAlign: 'center',
    paddingVertical: spacing.xs,
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.md,
  },
  stateBox: {
    padding: spacing.lg,
    alignItems: 'center',
  },
  stateText: {
    color: colors.textSecondary,
    textAlign: 'center',
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.md,
  },
  retryText: {
    color: colors.textPrimary,
    textDecorationLine: 'underline',
    marginTop: spacing.sm,
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.md,
  },
});

export default SearchScreen;
