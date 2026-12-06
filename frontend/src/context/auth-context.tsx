'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, getStoredToken, setStoredToken } from '@/lib/api';
import type { AuthResponse, AuthUser, RoleUser } from '@/types/api';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<AuthUser>;
  register: (
    nama_lengkap: string,
    username: string,
    password: string,
  ) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function getDashboardPathByRole(role: RoleUser): string {
  switch (role) {
    case 'admin':
      return '/admin';
    case 'petugas':
      return '/petugas';
    case 'owner':
      return '/owner';
    case 'customer':
    default:
      return '/customer';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    await Promise.resolve();
    const storedToken = getStoredToken();
    if (!storedToken) {
      setUser(null);
      setToken(null);
      setIsLoading(false);
      return;
    }

    try {
      const profile = await apiFetch<AuthUser>('/auth/me', {
        token: storedToken,
      });
      setUser(profile);
      setToken(storedToken);
    } catch {
      setStoredToken(null);
      setUser(null);
      setToken(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refreshUser();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshUser]);

  const login = useCallback(
    async (username: string, password: string): Promise<AuthUser> => {
      const res = await apiFetch<AuthResponse>('/auth/login', {
        method: 'POST',
        body: { username, password },
        token: null,
      });

      setStoredToken(res.access_token);
      setToken(res.access_token);
      setUser(res.user);
      router.push(getDashboardPathByRole(res.user.role));
      return res.user;
    },
    [router],
  );

  const register = useCallback(
    async (
      nama_lengkap: string,
      username: string,
      password: string,
    ): Promise<AuthUser> => {
      const res = await apiFetch<AuthResponse>('/auth/register', {
        method: 'POST',
        body: { nama_lengkap, username, password },
        token: null,
      });

      setStoredToken(res.access_token);
      setToken(res.access_token);
      setUser(res.user);
      router.push('/customer');
      return res.user;
    },
    [router],
  );

  const logout = useCallback(async () => {
    const currentToken = getStoredToken();
    try {
      if (currentToken) {
        await apiFetch('/auth/logout', {
          method: 'POST',
          token: currentToken,
        });
      }
    } catch {
      // Tetap lanjut bersihkan token di client meskipun request logout gagal
    } finally {
      setStoredToken(null);
      setToken(null);
      setUser(null);
      router.push('/login');
    }
  }, [router]);

  return (
    <AuthContext.Provider
      value={{ user, token, isLoading, login, register, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

