import { userService } from './userService';
import { BackendUser, User } from '../types';

export class AuthError extends Error {}

export const mapBackendUser = (backendUser: BackendUser): User => ({
  id: String(backendUser.userId),
  userId: backendUser.userId,
  name: `${backendUser.firstName} ${backendUser.lastName}`.trim(),
  firstName: backendUser.firstName,
  lastName: backendUser.lastName,
  email: backendUser.email,
  phone: backendUser.phone ?? undefined,
  isGuest: false,
});

export async function logIn(email: string, password: string): Promise<User> {
  try {
    return mapBackendUser(await userService.login({ email, password }));
  } catch (error: any) {
    throw new AuthError(error.message || 'Invalid email or password.');
  }
}

export async function register(
  firstName: string,
  lastName: string,
  email: string,
  password: string
): Promise<User> {
  try {
    return mapBackendUser(
      await userService.register({ firstName, lastName, email, password })
    );
  } catch (error: any) {
    throw new AuthError(error.message || 'Registration failed.');
  }
}

export interface ProfileChanges {
  firstName: string;
  lastName: string;
  email: string;
  phone: string; // empty string removes the phone number
}

// FR-6.2: save the edited profile on the backend and return the updated user.
export async function updateProfile(userId: number, changes: ProfileChanges): Promise<User> {
  try {
    return mapBackendUser(await userService.updateUser(userId, changes));
  } catch (error: any) {
    if (error?.status === 409) {
      throw new AuthError('That email is already used by another account.');
    }
    if (error?.status === 0) {
      throw new AuthError('No connection. Your changes were not saved, please try again.');
    }
    throw new AuthError(error?.message || 'Could not save your profile.');
  }
}

// FR-6.3: delete the account on the backend.
export async function deleteAccount(userId: number): Promise<void> {
  try {
    await userService.deleteUser(userId);
  } catch (error: any) {
    if (error?.status === 0) {
      throw new AuthError('No connection. Your account was not deleted, please try again.');
    }
    throw new AuthError(error?.message || 'Could not delete your account.');
  }
}
