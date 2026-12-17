// Who is signed in, shared with every screen through the Context API.
//
//   const { user, signIn, signOut } = useAuth();
//
import * as SecureStore from 'expo-secure-store';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import * as api from '@/services/api';
import { connectSocket, disconnectSocket } from '@/services/socket';
import type { User } from '@/types';

const TOKEN_KEY = 'eventradar_token';

type AuthContextValue = {
  user: User | null;
  token: string | null;
  ready: boolean; // false while we check for a saved login on startup
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  setUser: (user: User) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // On startup: if a token was saved, use it and load the user
  useEffect(() => {
    (async () => {
      const saved = await SecureStore.getItemAsync(TOKEN_KEY);
      if (saved) {
        api.setAuthToken(saved);
        try {
          setUser(await api.getMe());
          setToken(saved);
          connectSocket(saved);
        } catch {
          await SecureStore.deleteItemAsync(TOKEN_KEY); // token expired or server reset
          api.setAuthToken(null);
        }
      }
      setReady(true);
    })();
  }, []);

  async function start(result: { token: string; user: User }) {
    await SecureStore.setItemAsync(TOKEN_KEY, result.token);
    api.setAuthToken(result.token);
    connectSocket(result.token);
    setToken(result.token);
    setUser(result.user);
  }

  const value: AuthContextValue = {
    user,
    token,
    ready,
    signIn: async (email, password) => start(await api.login(email, password)),
    signUp: async (name, email, password) => start(await api.register(name, email, password)),
    signOut: async () => {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      api.setAuthToken(null);
      disconnectSocket();
      setToken(null);
      setUser(null);
    },
    setUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
