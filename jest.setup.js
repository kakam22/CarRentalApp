/* global jest */
// Global Jest setup for the frontend tests.

// AsyncStorage has no native module under Jest: use the in-memory mock shipped with the library.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Icon fonts are loaded through expo-font/expo-asset, which do not run under Jest.
// Render each icon as an empty placeholder: the tests check text and behaviour, not glyphs.
jest.mock('@expo/vector-icons', () => {
  const Icon = () => null;
  return new Proxy({}, { get: (_target, name) => (name === '__esModule' ? true : Icon) });
});

// Screens call router.push from expo-router; tests only need to see that it was called.
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => ({}),
  Link: ({ children }) => children,
}));
