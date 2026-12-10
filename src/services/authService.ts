import { userService } from './userService';
import { User } from '../types';

export class AuthError extends Error {}

export async function logIn(email: string, password: string): Promise<User> {
  try {
    const backendUser = await userService.login({ email, password });
    return {
      id: String(backendUser.userId),
      userId: backendUser.userId,
      name: `${backendUser.firstName} ${backendUser.lastName}`.trim(),
      firstName: backendUser.firstName,
      lastName: backendUser.lastName,
      email: backendUser.email,
      isGuest: false,
    };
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
    const backendUser = await userService.register({
      firstName,
      lastName,
      email,
      password,
    });
    return {
      id: String(backendUser.userId),
      userId: backendUser.userId,
      name: `${backendUser.firstName} ${backendUser.lastName}`.trim(),
      firstName: backendUser.firstName,
      lastName: backendUser.lastName,
      email: backendUser.email,
      isGuest: false,
    };
  } catch (error: any) {
    throw new AuthError(error.message || 'Registration failed.');
  }
}
