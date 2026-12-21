import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { CarCard } from '../CarCard';
import { StatusBadge } from '../StatusBadge';
import { Car } from '../../types';

const car: Car = {
  id: '3',
  name: 'Tesla Model 3',
  type: 'Electric',
  pricePerDay: 89,
  seats: 5,
  transmission: 'Auto',
  fuel: 'Electric',
  bags: 2,
  rating: 4.8,
  reviewCount: 94,
  imageUrl: null,
  features: [],
};

describe('CarCard', () => {
  it('shows name, price per day, seats, transmission and rating', async () => {
    await render(<CarCard car={car} />);

    expect(screen.getByText('Tesla Model 3')).toBeTruthy();
    expect(screen.getByText('89,00 kr./day')).toBeTruthy();
    expect(screen.getByText('5')).toBeTruthy();
    expect(screen.getByText('Auto')).toBeTruthy();
    expect(screen.getByText('4.8')).toBeTruthy();
  });

  it('passes the car id to onPress when tapped', async () => {
    const onPress = jest.fn();
    await render(<CarCard car={car} onPress={onPress} />);

    await fireEvent.press(screen.getByText('Tesla Model 3'));

    expect(onPress).toHaveBeenCalledWith('3');
  });
});

describe('StatusBadge', () => {
  it.each(['Confirmed', 'Pending', 'Completed', 'Cancelled'] as const)('shows the %s label', async (status) => {
    await render(<StatusBadge status={status} />);
    expect(screen.getByText(status)).toBeTruthy();
  });
});
