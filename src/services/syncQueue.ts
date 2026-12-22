import AsyncStorage from '@react-native-async-storage/async-storage';
import { BookingProgress, BookingRequest, runBooking } from './bookingFlow';
import { reservationService } from './reservationService';

export const QUEUE_KEY = 'sync:queue';
export const MAX_ATTEMPTS = 6;
const FIRST_DELAY_MS = 5_000;
const MAX_DELAY_MS = 5 * 60_000;

export type SyncStatus = 'pending' | 'sending' | 'failed' | 'done';

interface BaseAction {
  id: string;
  userId: number;
  label: string;
  status: SyncStatus;
  attempts: number;
  nextAttemptAt: number;
  createdAt: number;
  lastError?: string;
}

export interface BookingAction extends BaseAction {
  kind: 'booking';
  request: BookingRequest;
  progress: BookingProgress;
}

export interface CancelAction extends BaseAction {
  kind: 'cancel';
  reservationId: number;
}

export type SyncAction = BookingAction | CancelAction;

export type NewSyncAction =
  | Omit<BookingAction, 'id' | 'status' | 'attempts' | 'nextAttemptAt' | 'createdAt'>
  | Omit<CancelAction, 'id' | 'status' | 'attempts' | 'nextAttemptAt' | 'createdAt'>;

export function backoffDelay(attempts: number): number {
  return Math.min(FIRST_DELAY_MS * 2 ** attempts, MAX_DELAY_MS);
}

export function isNetworkError(error: unknown): boolean {
  return (error as { status?: number })?.status === 0;
}

export async function loadQueue(): Promise<SyncAction[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    const actions: SyncAction[] = raw ? JSON.parse(raw) : [];
    return actions.map((a) => (a.status === 'sending' ? { ...a, status: 'pending' } : a));
  } catch {
    return [];
  }
}

export async function saveQueue(actions: SyncAction[]): Promise<void> {
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(actions));
}

export function createAction(action: NewSyncAction, now: number = Date.now()): SyncAction {
  return {
    ...action,
    id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
    status: 'pending',
    attempts: 1,
    nextAttemptAt: now + backoffDelay(0),
    createdAt: now,
  } as SyncAction;
}

async function send(action: SyncAction, onProgress: (p: BookingProgress) => void): Promise<void> {
  if (action.kind === 'booking') {
    await runBooking(action.request, action.progress, onProgress);
  } else {
    await reservationService.cancelReservation(action.reservationId);
  }
}

export async function attempt(action: SyncAction, now: number = Date.now()): Promise<SyncAction> {
  let progress = action.kind === 'booking' ? { ...action.progress } : undefined;
  try {
    await send(action, (p) => (progress = p));
    return { ...action, ...(progress ? { progress } : {}), status: 'done', lastError: undefined } as SyncAction;
  } catch (error) {
    const attempts = action.attempts + 1;
    const message = (error as Error)?.message ?? 'Unknown error';
    const giveUp = !isNetworkError(error) || attempts >= MAX_ATTEMPTS;
    return {
      ...action,
      ...(progress ? { progress } : {}),
      attempts,
      status: giveUp ? 'failed' : 'pending',
      nextAttemptAt: now + backoffDelay(attempts - 1),
      lastError: message,
    } as SyncAction;
  }
}

export function dueActions(actions: SyncAction[], now: number = Date.now()): SyncAction[] {
  return actions.filter((a) => a.status === 'pending' && a.nextAttemptAt <= now);
}
