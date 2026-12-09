import AsyncStorage from '@react-native-async-storage/async-storage';

export async function fetchWithCache<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  try {
    const fresh = await fetcher();
    await AsyncStorage.setItem(key, JSON.stringify(fresh));
    return fresh;
  } catch {
    const cached = await AsyncStorage.getItem(key);
    if (cached) return JSON.parse(cached) as T;
    throw new Error('Offline no cache.');
  }
}