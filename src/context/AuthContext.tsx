import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '../types';
import * as authService from '../services/authService';

export const GUEST_USER: User = {
  id: 'guest',
  name: 'Guest',
  email: '',
  isGuest: true,
};

type AuthContextValue = {
  user: User | null;
  logIn: (email: string, password: string) => Promise<void>;
  signUp: (
    firstName: string,
    lastName: string,
    email: string,
    password: string
  ) => Promise<void>;
  continueAsGuest: () => void;
  logOut: () => void;
  updateProfile: (changes: authService.ProfileChanges) => Promise<void>;
  deleteAccount: () => Promise<void>;
};

const USER_KEY = 'auth:user';

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  // On startup restore the saved user
  useEffect(() => {
    AsyncStorage.getItem(USER_KEY)
      .then((saved) => {
        if (saved) setUserState(JSON.parse(saved) as User);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  // Same as before but also saves or removes the user on the device
  const setUser = (next: User | null) => {
    setUserState(next);
    const save = next
      ? AsyncStorage.setItem(USER_KEY, JSON.stringify(next))
      : AsyncStorage.removeItem(USER_KEY);
    save.catch(() => {});
  };

  const value: AuthContextValue = {
    user,
    logIn: async (email, password) => {
      const loggedUser = await authService.logIn(email, password);
      setUser(loggedUser);
    },
    signUp: async (firstName, lastName, email, password) => {
      const newUser = await authService.register(firstName, lastName, email, password);
      setUser(newUser);
    },
    continueAsGuest: () => setUser(GUEST_USER),
    logOut: () => setUser(null),
    updateProfile: async (changes) => {
      if (!user?.userId) throw new authService.AuthError('Log in to edit your profile.');
      const updated = await authService.updateProfile(user.userId, changes);
      setUser(updated);
    },
    deleteAccount: async () => {
      if (!user?.userId) throw new authService.AuthError('Log in to delete your account.');
      await authService.deleteAccount(user.userId);
      // Remove this user's saved trips from the device as well
      await AsyncStorage.removeItem(`trips:${user.userId}`).catch(() => {});
      setUser(null);
    },
  };
  if (!ready) return null;

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
