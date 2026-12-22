import React from 'react';
import { Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SyncProvider, useSync } from '../SyncContext';
import { SyncNotice } from '../../components/SyncNotice';
import { reservationService } from '../../services/reservationService';
import { QUEUE_KEY } from '../../services/syncQueue';

jest.mock('react-native-safe-area-context', () =>
  jest.requireActual('react-native-safe-area-context/jest/mock').default
);
jest.mock('../../services/reservationService', () => ({
  reservationService: { cancelReservation: jest.fn() },
}));

const mockCancel = reservationService.cancelReservation as jest.Mock;

function QueueButton() {
  const { actions, enqueue } = useSync();
  return (
    <>
      <Text onPress={() => enqueue({ kind: 'cancel', userId: 1, label: 'Cancel booking #7', reservationId: 7 })}>
        queue
      </Text>
      <Text>{`queued: ${actions.length}`}</Text>
    </>
  );
}

async function renderWithSync() {
  await render(
    <SyncProvider>
      <QueueButton />
      <SyncNotice />
    </SyncProvider>
  );
}

describe('SyncProvider (NFR-K2, NFR-K3)', () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    await AsyncStorage.clear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('retries in the background and tells the user when it worked', async () => {
    mockCancel.mockRejectedValueOnce({ status: 0, message: 'Network request failed' }).mockResolvedValue({});
    await renderWithSync();

    await fireEvent.press(screen.getByText('queue'));
    expect(screen.getByText('queued: 1')).toBeTruthy();
    expect(JSON.parse((await AsyncStorage.getItem(QUEUE_KEY))!)).toHaveLength(1);

    await act(async () => {
      await jest.advanceTimersByTimeAsync(5_000);
    });
    expect(mockCancel).toHaveBeenCalledTimes(1);
    expect(screen.getByText('queued: 1')).toBeTruthy();

    await act(async () => {
      await jest.advanceTimersByTimeAsync(10_000);
    });
    expect(mockCancel).toHaveBeenCalledTimes(2);
    expect(screen.getByText('queued: 0')).toBeTruthy();
    expect(screen.getByText('Sent: Cancel booking #7')).toBeTruthy();

    await act(async () => {
      await jest.advanceTimersByTimeAsync(6_000);
    });
    expect(screen.queryByText('Sent: Cancel booking #7')).toBeNull();
  });

  it('tells the user when an action cannot be sent', async () => {
    mockCancel.mockRejectedValue({ status: 404, message: 'Reservation not found' });
    await renderWithSync();

    await fireEvent.press(screen.getByText('queue'));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(5_000);
    });

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText(/Could not send: Cancel booking #7/)).toBeTruthy();
    expect(screen.getByText('queued: 1')).toBeTruthy();
  });
});
