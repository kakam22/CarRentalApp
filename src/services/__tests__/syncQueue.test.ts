import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  attempt,
  backoffDelay,
  createAction,
  dueActions,
  isNetworkError,
  loadQueue,
  MAX_ATTEMPTS,
  QUEUE_KEY,
  saveQueue,
  SyncAction,
} from '../syncQueue';
import { reservationService } from '../reservationService';
import { rentalService } from '../rentalService';
import { paymentService } from '../paymentService';

jest.mock('../reservationService', () => ({
  reservationService: { createReservation: jest.fn(), confirmReservation: jest.fn(), cancelReservation: jest.fn() },
}));
jest.mock('../rentalService', () => ({ rentalService: { createRental: jest.fn() } }));
jest.mock('../paymentService', () => ({ paymentService: { createPayment: jest.fn(), processPayment: jest.fn() } }));

const offline = { status: 0, message: 'Network request failed' };
const request = {
  userId: 1,
  vehicleId: 10,
  pickupLocationId: 1,
  returnLocationId: 1,
  pickupDate: '2027-01-10',
  returnDate: '2027-01-14',
  method: 'MOBILEPAY' as const,
};

const newBooking = (progress = {}) =>
  createAction({ kind: 'booking', userId: 1, label: 'Booking Volvo XC60', request, progress }, 1000);

describe('sync queue (NFR-K2)', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    (reservationService.createReservation as jest.Mock).mockResolvedValue({ reservationId: 100 });
    (reservationService.confirmReservation as jest.Mock).mockResolvedValue({});
    (rentalService.createRental as jest.Mock).mockResolvedValue({ rentalId: 200 });
    (paymentService.createPayment as jest.Mock).mockResolvedValue({ paymentId: 300 });
    (paymentService.processPayment as jest.Mock).mockResolvedValue({ paymentId: 300, amount: 3580 });
  });

  it('waits longer after each failed try, up to 5 minutes', () => {
    expect([0, 1, 2, 3].map(backoffDelay)).toEqual([5000, 10000, 20000, 40000]);
    expect(backoffDelay(20)).toBe(5 * 60_000);
  });

  it('only treats a missing connection as worth retrying', () => {
    expect(isNetworkError(offline)).toBe(true);
    expect(isNetworkError({ status: 409 })).toBe(false);
    expect(isNetworkError(new Error('boom'))).toBe(false);
  });

  it('a new action waits 5 s before its first retry', () => {
    const action = newBooking();
    expect(action).toMatchObject({ status: 'pending', attempts: 1, nextAttemptAt: 6000 });
    expect(dueActions([action], 5999)).toHaveLength(0);
    expect(dueActions([action], 6000)).toHaveLength(1);
  });

  it('resumes a booking where it stopped, so nothing is booked or paid twice', async () => {
    const result = await attempt(newBooking({ reservationId: 100, confirmed: true, rentalId: 200 }));

    expect(result.status).toBe('done');
    expect(reservationService.createReservation).not.toHaveBeenCalled();
    expect(rentalService.createRental).not.toHaveBeenCalled();
    expect(paymentService.createPayment).toHaveBeenCalledWith(200, { method: 'MOBILEPAY' });
    expect(paymentService.processPayment).toHaveBeenCalledWith(300);
  });

  it('remembers the steps that worked when the connection drops again', async () => {
    (rentalService.createRental as jest.Mock).mockRejectedValue(offline);

    const result = await attempt(newBooking(), 10_000);

    expect(result.status).toBe('pending');
    expect(result.attempts).toBe(2);
    expect(result.nextAttemptAt).toBe(10_000 + backoffDelay(1));
    expect(result.kind === 'booking' && result.progress).toEqual({ reservationId: 100, confirmed: true });
  });

  it('gives up when the backend says no, or after too many tries', async () => {
    (reservationService.createReservation as jest.Mock).mockRejectedValue({ status: 409, message: 'Vehicle is not available' });
    const refused = await attempt(newBooking());
    expect(refused).toMatchObject({ status: 'failed', lastError: 'Vehicle is not available' });

    (reservationService.createReservation as jest.Mock).mockRejectedValue(offline);
    const tired = await attempt({ ...newBooking(), attempts: MAX_ATTEMPTS - 1 });
    expect(tired.status).toBe('failed');
  });

  it('sends a queued cancellation', async () => {
    const cancel = createAction({ kind: 'cancel', userId: 1, label: 'Cancel #7', reservationId: 7 });
    const result = await attempt(cancel);

    expect(reservationService.cancelReservation).toHaveBeenCalledWith(7);
    expect(result.status).toBe('done');
  });

  it('keeps the queue on the device, and resets an action that was sending when the app closed', async () => {
    const sending: SyncAction = { ...newBooking(), status: 'sending' };
    await saveQueue([sending]);

    expect(JSON.parse((await AsyncStorage.getItem(QUEUE_KEY))!)).toHaveLength(1);
    const [loaded] = await loadQueue();
    expect(loaded.status).toBe('pending');
  });
});
