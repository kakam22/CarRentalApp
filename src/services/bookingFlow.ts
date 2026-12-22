import { reservationService } from './reservationService';
import { rentalService } from './rentalService';
import { paymentService } from './paymentService';
import { BackendPayment, PaymentMethod } from '../types';

export interface BookingRequest {
  userId: number;
  vehicleId: number;
  pickupLocationId: number;
  returnLocationId: number;
  pickupDate: string;
  returnDate: string;
  method: PaymentMethod;
}

export interface BookingProgress {
  reservationId?: number;
  confirmed?: boolean;
  rentalId?: number;
  paymentId?: number;
  paid?: BackendPayment;
}

export async function runBooking(
  request: BookingRequest,
  progress: BookingProgress,
  onProgress?: (progress: BookingProgress) => void
): Promise<Required<Pick<BookingProgress, 'reservationId' | 'paid'>>> {
  const step = (change: Partial<BookingProgress>) => {
    Object.assign(progress, change);
    onProgress?.({ ...progress });
  };

  if (!progress.reservationId) {
    const reservation = await reservationService.createReservation({
      user: { userId: request.userId },
      vehicle: { vehicleId: request.vehicleId },
      pickupLocation: { locationId: request.pickupLocationId },
      returnLocation: { locationId: request.returnLocationId },
      pickupDate: request.pickupDate,
      returnDate: request.returnDate,
    });
    if (!reservation.reservationId) {
      throw new Error('Reservation was created but did not return a valid reservationId.');
    }
    step({ reservationId: reservation.reservationId });
  }

  if (!progress.confirmed) {
    await reservationService.confirmReservation(progress.reservationId!);
    step({ confirmed: true });
  }

  if (!progress.rentalId) {
    const rental = await rentalService.createRental(progress.reservationId!);
    if (!rental.rentalId) {
      throw new Error('Rental was created but did not return a valid rentalId.');
    }
    step({ rentalId: rental.rentalId });
  }

  if (!progress.paymentId) {
    const payment = await paymentService.createPayment(progress.rentalId!, { method: request.method });
    if (!payment.paymentId) {
      throw new Error('Payment was created but did not return a valid paymentId.');
    }
    step({ paymentId: payment.paymentId });
  }

  if (!progress.paid) {
    step({ paid: await paymentService.processPayment(progress.paymentId!) });
  }

  return { reservationId: progress.reservationId!, paid: progress.paid! };
}
