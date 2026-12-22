import { ImageSourcePropType } from 'react-native';

const CAR_IMAGES: Record<number, ImageSourcePropType> = {
  1: require('../../assets/cars/1.jpg'),
  2: require('../../assets/cars/2.jpg'),
  3: require('../../assets/cars/3.jpg'),
  4: require('../../assets/cars/4.jpg'),
  5: require('../../assets/cars/5.jpg'),
  6: require('../../assets/cars/6.jpg'),
  7: require('../../assets/cars/7.jpg'),
  8: require('../../assets/cars/8.jpg'),
  9: require('../../assets/cars/9.jpg'),
  10: require('../../assets/cars/10.jpg'),
  11: require('../../assets/cars/11.jpg'),
  12: require('../../assets/cars/12.jpg'),
  13: require('../../assets/cars/13.jpg'),
  14: require('../../assets/cars/14.jpg'),
  15: require('../../assets/cars/15.jpg'),
  16: require('../../assets/cars/16.jpg'),
  17: require('../../assets/cars/17.jpg'),
};

export function getCarImage(vehicleId?: number): ImageSourcePropType | undefined {
  return vehicleId === undefined ? undefined : CAR_IMAGES[vehicleId];
}
