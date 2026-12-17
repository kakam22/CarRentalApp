// The screen is a route in src/app; its test lives here because every file under src/app becomes a route.
import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import EditProfileScreen from '../../app/edit-profile';
import { useAuth } from '../../context/AuthContext';
import { AuthError } from '../../services/authService';

jest.mock('../../context/AuthContext', () => ({ useAuth: jest.fn() }));

const mockUpdateProfile = jest.fn();
const mockDeleteAccount = jest.fn();

const loggedIn = () =>
  (useAuth as jest.Mock).mockReturnValue({
    user: { id: '1', userId: 1, name: 'John Doe', firstName: 'John', lastName: 'Doe', email: 'john@example.com', phone: '+45 12 34 56 78', isGuest: false },
    updateProfile: mockUpdateProfile,
    deleteAccount: mockDeleteAccount,
  });

describe('EditProfileScreen', () => {
  let alertSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    loggedIn();
  });

  it('starts with the current profile filled in', async () => {
    await render(<EditProfileScreen />);

    expect(screen.getByLabelText('First name').props.value).toBe('John');
    expect(screen.getByLabelText('Last name').props.value).toBe('Doe');
    expect(screen.getByLabelText('Email').props.value).toBe('john@example.com');
    expect(screen.getByLabelText('Phone').props.value).toBe('+45 12 34 56 78');
  });

  it('saves the trimmed changes and goes back (FR-6.2)', async () => {
    mockUpdateProfile.mockResolvedValue(undefined);
    await render(<EditProfileScreen />);

    await fireEvent.changeText(screen.getByLabelText('First name'), '  Johnny ');
    await fireEvent.press(screen.getByLabelText('Save changes'));

    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(mockUpdateProfile).toHaveBeenCalledWith({
      firstName: 'Johnny',
      lastName: 'Doe',
      email: 'john@example.com',
      phone: '+45 12 34 56 78',
    });
  });

  it('does not save an invalid phone number', async () => {
    await render(<EditProfileScreen />);

    await fireEvent.changeText(screen.getByLabelText('Phone'), 'call me');
    await fireEvent.press(screen.getByLabelText('Save changes'));

    expect(screen.getByText(/valid phone number/)).toBeTruthy();
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });

  it('lets the phone number be removed', async () => {
    mockUpdateProfile.mockResolvedValue(undefined);
    await render(<EditProfileScreen />);

    await fireEvent.changeText(screen.getByLabelText('Phone'), '   ');
    await fireEvent.press(screen.getByLabelText('Save changes'));

    await waitFor(() => expect(mockUpdateProfile).toHaveBeenCalledWith(expect.objectContaining({ phone: '' })));
  });

  it('does not save an invalid email', async () => {
    await render(<EditProfileScreen />);

    await fireEvent.changeText(screen.getByLabelText('Email'), 'not-an-email');
    await fireEvent.press(screen.getByLabelText('Save changes'));

    expect(screen.getByText('Please enter a valid email address.')).toBeTruthy();
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });

  it('shows the error and stays on the screen when saving fails', async () => {
    mockUpdateProfile.mockRejectedValue(new AuthError('That email is already used by another account.'));
    await render(<EditProfileScreen />);

    await fireEvent.press(screen.getByLabelText('Save changes'));

    expect(await screen.findByText('That email is already used by another account.')).toBeTruthy();
    expect(router.back).not.toHaveBeenCalled();
  });

  it('asks for confirmation before deleting, and does nothing on Cancel (FR-6.3)', async () => {
    await render(<EditProfileScreen />);

    await fireEvent.press(screen.getByLabelText('Delete account'));

    expect(alertSpy).toHaveBeenCalledWith('Delete account?', expect.any(String), expect.any(Array));
    expect(mockDeleteAccount).not.toHaveBeenCalled();
  });

  it('deletes the account and returns to login after confirming (FR-6.3)', async () => {
    mockDeleteAccount.mockResolvedValue(undefined);
    await render(<EditProfileScreen />);

    await fireEvent.press(screen.getByLabelText('Delete account'));
    const buttons = alertSpy.mock.calls[0][2] as { text: string; onPress?: () => void }[];
    await act(async () => buttons.find((b) => b.text === 'Delete')!.onPress!());

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    expect(mockDeleteAccount).toHaveBeenCalled();
  });

  it('asks a guest to log in instead of showing the form', async () => {
    (useAuth as jest.Mock).mockReturnValue({ user: { id: 'guest', name: 'Guest', email: '', isGuest: true } });
    await render(<EditProfileScreen />);

    expect(screen.getByText('Log in to edit your profile.')).toBeTruthy();
    expect(screen.queryByLabelText('Save changes')).toBeNull();
  });
});
