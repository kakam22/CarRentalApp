import { apiClient } from './apiClient';
import { BackendPayment, PaymentMethod, PaymentStatus } from '../types';

export interface CreatePaymentPayload {
  method: PaymentMethod;
}

export const paymentService = {
  getAllPayments: () =>
    apiClient.get<BackendPayment[]>('/api/payments'),

  getPaymentById: (id: number) =>
    apiClient.get<BackendPayment>(`/api/payments/${id}`),

  getPaymentByRental: (rentalId: number) =>
    apiClient.get<BackendPayment>(`/api/payments/rental/${rentalId}`),

  getPaymentsByStatus: (status: PaymentStatus) =>
    apiClient.get<BackendPayment[]>(`/api/payments/status/${status}`),

  createPayment: (rentalId: number, data: CreatePaymentPayload) =>
    apiClient.post<BackendPayment>(`/api/payments/rental/${rentalId}`, data),

  processPayment: (id: number) =>
    apiClient.patch<BackendPayment>(`/api/payments/${id}/process`),

  refundPayment: (id: number) =>
    apiClient.patch<BackendPayment>(`/api/payments/${id}/refund`),
};
