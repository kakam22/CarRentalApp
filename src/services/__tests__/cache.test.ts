// NFR-K1 (offline availability): data already fetched stays available without a network.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchWithCache } from '../cache';

describe('fetchWithCache (NFR-K1)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('returns fresh data and saves it when the request succeeds', async () => {
    const data = [{ id: '1', name: 'Tesla Model 3' }];

    const result = await fetchWithCache('cars', async () => data);

    expect(result).toEqual(data);
    expect(JSON.parse((await AsyncStorage.getItem('cars'))!)).toEqual(data);
  });

  it('returns the saved data when the request fails (offline)', async () => {
    const data = [{ id: '1', name: 'Tesla Model 3' }];
    await fetchWithCache('cars', async () => data);

    const result = await fetchWithCache('cars', async () => {
      throw new Error('Network request failed');
    });

    expect(result).toEqual(data);
  });

  it('throws when offline and nothing has been saved yet', async () => {
    await expect(
      fetchWithCache('cars', async () => {
        throw new Error('Network request failed');
      })
    ).rejects.toThrow('Offline no cache.');
  });

  it('replaces old saved data with newer data from the server', async () => {
    await fetchWithCache('cars', async () => ['old']);
    await fetchWithCache('cars', async () => ['new']);

    const offline = await fetchWithCache('cars', async () => {
      throw new Error('offline');
    });

    expect(offline).toEqual(['new']);
  });

  it('keeps separate keys apart', async () => {
    await fetchWithCache('cars', async () => ['car']);
    await fetchWithCache('trips', async () => ['trip']);

    const fail = async (): Promise<string[]> => {
      throw new Error('offline');
    };
    expect(await fetchWithCache('cars', fail)).toEqual(['car']);
    expect(await fetchWithCache('trips', fail)).toEqual(['trip']);
  });
});
