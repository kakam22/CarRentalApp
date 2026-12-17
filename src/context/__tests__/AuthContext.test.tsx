import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AuthProvider, useAuth } from '../AuthContext';
import * as authService from '../../services/authService';
import { User } from '../../types';

jest.mock('../../services/authService', () => ({
  ...jest.requireActual('../../services/authService'),
  logIn: jest.fn(),
  updateProfile: jest.fn(),
  deleteAccount: jest.fn(),
}));

const john: User = {
  id: '1',
  userId: 1,
  name: 'John Doe',
  firstName: 'John',
  lastName: 'Doe',
  email: 'john@example.com',
  isGuest: false,
};

const wrapper = ({ children }: { children: React.ReactNode }) => <AuthProvider>{children}</AuthProvider>;

async function renderLoggedIn() {
  (authService.logIn as jest.Mock).mockResolvedValue(john);
  const hook = await renderHook(() => useAuth(), { wrapper });
  await waitFor(() => expect(hook.result.current).toBeTruthy());
  await act(() => hook.result.current.logIn('john@example.com', 'password123'));
  return hook;
}

describe('AuthContext profile actions', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
  });

  it('updateProfile replaces the user and saves it on the device', async () => {
    const { result } = await renderLoggedIn();
    const updated = { ...john, firstName: 'Johnny', name: 'Johnny Doe' };
    (authService.updateProfile as jest.Mock).mockResolvedValue(updated);

    await act(() =>
      result.current.updateProfile({ firstName: 'Johnny', lastName: 'Doe', email: john.email, phone: '' })
    );

    expect(authService.updateProfile).toHaveBeenCalledWith(1, {
      firstName: 'Johnny',
      lastName: 'Doe',
      email: 'john@example.com',
      phone: '',
    });
    expect(result.current.user?.name).toBe('Johnny Doe');
    await waitFor(async () =>
      expect(JSON.parse((await AsyncStorage.getItem('auth:user'))!).name).toBe('Johnny Doe')
    );
  });

  it('deleteAccount logs out and removes the saved user and trips', async () => {
    const { result } = await renderLoggedIn();
    await AsyncStorage.setItem('trips:1', '[]');
    (authService.deleteAccount as jest.Mock).mockResolvedValue(undefined);

    await act(() => result.current.deleteAccount());

    expect(authService.deleteAccount).toHaveBeenCalledWith(1);
    expect(result.current.user).toBeNull();
    expect(await AsyncStorage.getItem('trips:1')).toBeNull();
    await waitFor(async () => expect(await AsyncStorage.getItem('auth:user')).toBeNull());
  });

  it('keeps the user logged in when deleting fails', async () => {
    const { result } = await renderLoggedIn();
    (authService.deleteAccount as jest.Mock).mockRejectedValue(new authService.AuthError('No connection'));

    await act(async () => {
      await expect(result.current.deleteAccount()).rejects.toThrow('No connection');
    });

    expect(result.current.user?.email).toBe('john@example.com');
  });

  it('refuses profile changes for a guest', async () => {
    const hook = await renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(hook.result.current).toBeTruthy());
    await act(() => hook.result.current.continueAsGuest());

    await expect(hook.result.current.deleteAccount()).rejects.toThrow('Log in to delete your account.');
    expect(authService.deleteAccount).not.toHaveBeenCalled();
  });
});
