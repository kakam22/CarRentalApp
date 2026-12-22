import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { CarImage } from '../CarImage';
import { getCarImage } from '../../data/carImages';

describe('CarImage (FR-3.4)', () => {
  it('has a photo for every sample car', () => {
    for (let id = 1; id <= 17; id++) {
      expect(getCarImage(id)).toBeDefined();
    }
  });

  it('shows the photo of the car', async () => {
    await render(<CarImage vehicleId={10} name="Volvo XC60" height={120} />);

    const photo = screen.getByLabelText('Photo of Volvo XC60');
    expect(photo.props.source).toBe(getCarImage(10));
    expect(photo.props.style).toEqual(expect.arrayContaining([expect.objectContaining({ height: 120 })]));
  });

  it('falls back to the placeholder for a car without a photo', async () => {
    await render(<CarImage vehicleId={999} name="New car" height={120} />);

    expect(screen.queryByLabelText('Photo of New car')).toBeNull();
    expect(screen.getByText('IMG')).toBeTruthy();
  });
});
