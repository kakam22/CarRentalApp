import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../context/AuthContext';
import { SyncProvider } from '../context/SyncContext';
import { SyncNotice } from '../components/SyncNotice';

export default function RootLayout() {
  return (
    <AuthProvider>
      <SyncProvider>
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="car-details" options={{ headerShown: false }} />
        <Stack.Screen name="trip-details" options={{ headerShown: false }} />
        <Stack.Screen name="payment" options={{ title: 'Payment' }} />
        <Stack.Screen name="sign-up" options={{ title: 'Sign Up' }} />
        <Stack.Screen name="edit-profile" options={{ title: 'Personal info' }} />
        <Stack.Screen name="BookingConfirmation" options={{ headerShown: false }}/>
      </Stack>
      <SyncNotice />
      <StatusBar style="dark" />
      </SyncProvider>
    </AuthProvider>
  );
}
