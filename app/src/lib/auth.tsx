import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api, ApiError, type User } from './api';

const TOKEN_KEY = 'heritage.token';

type AuthState = {
  loading: boolean;
  token: string | null;
  user: User | null;
  signIn: (identifier: string, password: string) => Promise<void>;
  signUp: (body: { identifier: string; password: string; displayName: string }) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const adopt = useCallback(async (newToken: string) => {
    const me = await api.me(newToken);
    await SecureStore.setItemAsync(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(me);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const saved = await SecureStore.getItemAsync(TOKEN_KEY);
        if (saved) await adopt(saved);
      } catch (e) {
        // Expired/invalid token: forget it. Network errors: keep it for next launch.
        if (e instanceof ApiError && e.status === 401) await SecureStore.deleteItemAsync(TOKEN_KEY);
      } finally {
        setLoading(false);
      }
    })();
  }, [adopt]);

  const value = useMemo<AuthState>(
    () => ({
      loading,
      token,
      user,
      signIn: async (identifier, password) => {
        const { access_token } = await api.login(identifier, password);
        await adopt(access_token);
      },
      signUp: async ({ identifier, password, displayName }) => {
        const isEmail = identifier.includes('@');
        const { access_token } = await api.register({
          ...(isEmail ? { email: identifier.trim() } : { phone: identifier.trim() }),
          password,
          display_name: displayName.trim(),
        });
        await adopt(access_token);
      },
      signOut: async () => {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
        setToken(null);
        setUser(null);
      },
    }),
    [loading, token, user, adopt],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
