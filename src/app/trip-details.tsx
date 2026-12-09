import { router, useLocalSearchParams } from 'expo-router';
import { TripDetailsScreen } from '../screens';

export default function TripDetailsRoute() {
  const { carId, locationId } = useLocalSearchParams<{ carId?: string; locationId?: string }>();

  return (
    <TripDetailsScreen
      carId={carId}
      locationId={locationId}
      onBackPress={() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace({ pathname: '/car-details', params: carId ? { carId } : {} });
        }
      }}
    />
  );
}
