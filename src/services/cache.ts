import AsyncStorage from '@react-native-async-storage/async-storage';

export type CachedResult<T> = { data: T; fromCache: boolean };

// Same as fetchWithCache, but also tells the caller whether the data came from the saved copy
export async function fetchWithCacheMeta<T>(
  key: string,
  fetcher: () => Promise<T>
): Promise<CachedResult<T>> {
  try {
    const fresh = await fetcher();
    await AsyncStorage.setItem(key, JSON.stringify(fresh));
    return { data: fresh, fromCache: false };
  } catch {
    const cached = await AsyncStorage.getItem(key);
    if (cached) return { data: JSON.parse(cached) as T, fromCache: true };
    throw new Error('Offline no cache.');
  }
}

export async function fetchWithCache<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  return (await fetchWithCacheMeta(key, fetcher)).data;
}