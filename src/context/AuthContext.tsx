import { createContext, ReactNode, useContext, useState } from 'react';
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
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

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
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
