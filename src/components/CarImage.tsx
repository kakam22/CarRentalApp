import React from 'react';
import { DimensionValue, Image, StyleSheet } from 'react-native';
import { getCarImage } from '../data/carImages';
import { colors, radii } from '../theme';
import { ImagePlaceholder } from './ImagePlaceholder';

export interface CarImageProps {
  vehicleId?: number;
  name: string;
  width?: DimensionValue;
  height: number;
  borderRadius?: number;
}

export const CarImage: React.FC<CarImageProps> = ({
  vehicleId,
  name,
  width = '100%',
  height,
  borderRadius = radii.lg,
}) => {
  const source = getCarImage(vehicleId);

  if (!source) {
    return (
      <ImagePlaceholder
        width={width}
        height={height}
        borderRadius={borderRadius}
        backgroundColor={colors.surface}
      />
    );
  }

  return (
    <Image
      source={source}
      resizeMode="cover"
      accessibilityRole="image"
      accessibilityLabel={`Photo of ${name}`}
      style={[styles.image, { width, height, borderRadius }]}
    />
  );
};

const styles = StyleSheet.create({
  image: {
    backgroundColor: colors.surface,
  },
});
