import { Platform } from 'react-native';

const DEFAULT_PORT = '8080';

const getDefaultHost = () => {
  if (Platform.OS === 'android') {
    // Android emulator loops back to host via 10.0.2.2
    return `http://10.0.2.2:${DEFAULT_PORT}`;
  }
  // iOS simulator, macOS, and Web loop back to host via localhost
  return `http://localhost:${DEFAULT_PORT}`;
};

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || getDefaultHost();
