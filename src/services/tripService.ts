import { mockTrips } from '../data/mockTrips';
import { Trip } from '../types';
import { fetchWithCache } from './cache';

const SIMULATE_OFFLINE = false;

export const getTrips = () =>
  fetchWithCache<Trip[]>('trips', async () => {
    if (SIMULATE_OFFLINE) throw new Error('offline');
    return mockTrips;
  });