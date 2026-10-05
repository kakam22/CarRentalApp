import React from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { PaymentScreen } from '../screens';

export default function PaymentRoute() {
  // Sent by the Trip Details step; extras is a comma-separated list of ids.
  const { carId, extras } = useLocalSearchParams<{ carId?: string; extras?: string }>();

  return (
    <PaymentScreen
      carId={carId}
      extras={extras ? extras.split(',') : []}
      onBackPress={() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace({ pathname: '/trip-details', params: carId ? { carId } : {} });
        }
      }}
    />
  );
}
