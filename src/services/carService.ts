import { mockCars } from '../data/mockCars';
import { Car } from '../types';
import { fetchWithCache } from './cache';

const SIMULATE_OFFLINE = false;

export const getCars = () =>
  fetchWithCache<Car[]>('cars', async () => {
    if (SIMULATE_OFFLINE) throw new Error('offline');
    return mockCars;
  });