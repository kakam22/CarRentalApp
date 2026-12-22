import { router } from 'expo-router';

// Passed to the login and sign-up screens when they are opened from the payment screen.
// The payment screen stays open underneath, so going back keeps the booking.
export const RETURN_TO_PAYMENT = { returnTo: 'payment' } as const;

export type AuthParams = { returnTo?: string };

export const isReturningToPayment = (params: AuthParams): boolean =>
  params.returnTo === RETURN_TO_PAYMENT.returnTo;

export function leaveAuthScreen(returning: boolean): void {
  if (returning && router.canGoBack()) router.back();
  else router.replace('/(tabs)/search');
}
