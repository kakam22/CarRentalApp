import { apiClient } from './apiClient';
import { BackendUser } from '../types';

export interface RegisterUserRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface LoginUserRequest {
  email: string;
  password: string;
}

export const userService = {
  register: (data: RegisterUserRequest) =>
    apiClient.post<BackendUser>('/auth/register', data),

  login: (data: LoginUserRequest) =>
    apiClient.post<BackendUser>('/auth/login', data),

  getAllUsers: () =>
    apiClient.get<BackendUser[]>('/auth/users'),

  getUserById: (userId: number) =>
    apiClient.get<BackendUser>(`/auth/users/${userId}`),

  getUserByEmail: (email: string) =>
    apiClient.get<BackendUser>(`/auth/users/email/${encodeURIComponent(email)}`),

  updateUser: (userId: number, data: Pick<BackendUser, 'firstName' | 'lastName' | 'email' | 'phone'>) =>
    apiClient.put<BackendUser>(`/auth/users/${userId}`, data),

  deleteUser: (userId: number) =>
    apiClient.delete<void>(`/auth/users/${userId}`),
};
