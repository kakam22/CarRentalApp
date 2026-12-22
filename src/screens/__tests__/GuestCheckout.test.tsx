import React from 'react';
import { Alert, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { router, Stack } from 'expo-router';
import LoginScreen from '../../app/index';
import SignUpScreen from '../../app/sign-up';
import PaymentScreen from '../../app/payment';
import { AuthProvider } from '../../context/AuthContext';
import * as authService from '../../services/authService';
import { vehicleService } from '../../services/vehicleService';

// These tests use the real router to check where the user ends up
jest.unmock('expo-router');
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);
jest.mock('../../context/SyncContext', () => ({ useSync: () => ({ enqueue: jest.fn() }) }));
jest.mock('../../services/vehicleService', () => ({ vehicleService: { getVehicleById: jest.fn() } }));
jest.mock('../../services/authService', () => ({
  AuthError: class AuthError extends Error {},
  logIn: jest.fn(),
  register: jest.fn(),
}));

const account = { id: '7', userId: 7, name: 'Oliver Test', email: 'oliver@example.com', phone: '+45 11 22 33 44', isGuest: false };

const RootLayout = () => (
  <AuthProvider>
    <Stack />
  </AuthProvider>
);

async function openPaymentAsGuest() {
  await renderRouter(
    {
      _layout: RootLayout,
      index: LoginScreen,
      'sign-up': SignUpScreen,
      payment: PaymentScreen,
      '(tabs)/search': () => <Text>Search screen</Text>,
    },
    { initialUrl: '/' }
  );
  await fireEvent.press(await screen.findByText('Continue as guest'));
  await screen.findByText('Search screen');
  await act(async () => router.push({ pathname: '/payment', params: { carId: '7', rentalDays: '5' } }));
  await fireEvent.changeText(await screen.findByPlaceholderText('Cardholder name'), 'Oliver Test');
}

async function chooseInAlert(label: string) {
  const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await fireEvent.press(screen.getByText(/^Pay /));
  const button = alertSpy.mock.calls[0][2]!.find((b) => b.text === label)!;
  await act(async () => button.onPress!());
}

async function expectBookingKept() {
  await waitFor(() => expect(screen.getByPlaceholderText('Cardholder name')).toBeTruthy());
  expect(screen.queryByPlaceholderText('Email address')).toBeNull();
  expect(screen.queryByText('Browsing as Guest')).toBeNull();
  expect(screen.getByPlaceholderText('Cardholder name').props.value).toBe('Oliver Test');
  expect(screen.getByText('Pay 1.625,00 kr.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: 'MobilePay' }));
  expect(screen.getByLabelText('MobilePay phone number').props.value).toBe(account.phone);
}

async function fillLogin() {
  await fireEvent.changeText(await screen.findByPlaceholderText(/email/i), account.email);
  await fireEvent.changeText(screen.getByPlaceholderText(/password/i), 'secret123');
}

async function fillSignUp() {
  await fireEvent.changeText(await screen.findByPlaceholderText('First Name'), 'Oliver');
  await fireEvent.changeText(screen.getByPlaceholderText('Last Name'), 'Test');
  await fillLogin();
}

describe('Guest checkout keeps the booking', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.restoreAllMocks();
    (vehicleService.getVehicleById as jest.Mock).mockResolvedValue({ id: '7', vehicleId: 7, name: 'Peugeot 208', pricePerDay: 325 });
    (authService.logIn as jest.Mock).mockResolvedValue(account);
    (authService.register as jest.Mock).mockResolvedValue(account);
  });

  it('returns to the same booking after logging in', async () => {
    await openPaymentAsGuest();
    await chooseInAlert('Log In');
    await fillLogin();
    await fireEvent.press(screen.getByText('Log In'));
    await expectBookingKept();
  });

  it('returns to the same booking after signing up', async () => {
    await openPaymentAsGuest();
    await chooseInAlert('Sign Up');
    await fillSignUp();
    await fireEvent.press(screen.getAllByText('Create Account').at(-1)!);
    await expectBookingKept();
  });

  it('keeps the booking when the guest switches from login to sign-up', async () => {
    await openPaymentAsGuest();
    await chooseInAlert('Log In');
    await fireEvent.press(await screen.findByText('Sign Up'));
    await fillSignUp();
    await fireEvent.press(screen.getAllByText('Create Account').at(-1)!);
    await expectBookingKept();
  });

  it('still opens Search after a normal login', async () => {
    await renderRouter(
      { _layout: RootLayout, index: LoginScreen, '(tabs)/search': () => <Text>Search screen</Text> },
      { initialUrl: '/' }
    );
    await fillLogin();
    await fireEvent.press(screen.getByText('Log In'));
    expect(await screen.findByText('Search screen')).toBeTruthy();
  });
});
