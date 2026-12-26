import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { userApi } from '../api/user.api';
import type { AuthResponse, UserMeResponse } from '../types/api';
import {
  VWALLET_REFRESH_TOKEN_KEY,
  clearMemoryAccessTokenOnly,
  clearSession,
  getStoredRefreshToken,
  logoutSession,
  refreshSessionSingleFlight,
  setSessionTokens,
  shouldClearSessionOnAuthError,
  subscribeSessionEvents,
} from './authStore';
import { extractApiError } from '../utils/validation';

export type AuthStatus = 'initializing' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  status: AuthStatus;
  user: UserMeResponse | null;
  bootstrapError: string | null;
  completeAuth: (auth: AuthResponse) => Promise<void>;
  refreshUserProfile: () => Promise<UserMeResponse | null>;
  markPinConfigured: () => void;
  retryBootstrap: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthStatus>('initializing');
  const [user, setUser] = useState<UserMeResponse | null>(null);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const isLoggingOutRef = useRef(false);

  const applyUnauthenticatedState = useCallback(() => {
    setUser(null);
    setBootstrapError(null);
    setStatus('unauthenticated');
    queryClient.clear();
  }, [queryClient]);

  const bootstrapAuth = useCallback(async () => {
    const refreshToken = getStoredRefreshToken();
    if (!refreshToken) {
      applyUnauthenticatedState();
      return;
    }

    setStatus('initializing');
    setBootstrapError(null);

    try {
      await refreshSessionSingleFlight();
      const me = await userApi.getMe();
      setUser(me);
      setStatus('authenticated');
    } catch (error) {
      if (shouldClearSessionOnAuthError(error) || !getStoredRefreshToken()) {
        clearSession();
        applyUnauthenticatedState();
      } else {
        // Giữ nguyên refreshToken trong localStorage khi lỗi mạng/5xx để người dùng thử lại
        const parsed = extractApiError(error, 'Không thể kết nối máy chủ để khôi phục phiên đăng nhập');
        setBootstrapError(parsed.message);
      }
    }
  }, [applyUnauthenticatedState]);

  useEffect(() => {
    void bootstrapAuth();
  }, [bootstrapAuth]);

  useEffect(() => {
    const unsubscribe = subscribeSessionEvents((event) => {
      if (event.type === 'cleared' && !isLoggingOutRef.current) {
        applyUnauthenticatedState();
      }
    });

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== VWALLET_REFRESH_TOKEN_KEY) {
        return;
      }
      if (event.newValue === null) {
        // Tab khác vừa logout hoặc phiên bị thu hồi -> ngắt phiên trên tab hiện tại ngay
        clearMemoryAccessTokenOnly();
        applyUnauthenticatedState();
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      unsubscribe();
      window.removeEventListener('storage', handleStorage);
    };
  }, [applyUnauthenticatedState]);

  const completeAuth = useCallback(async (auth: AuthResponse) => {
    setSessionTokens(auth.accessToken, auth.refreshToken);
    setBootstrapError(null);
    try {
      const me = await userApi.getMe();
      setUser(me);
    } catch {
      setUser({
        userId: auth.userId,
        phoneNumber: auth.phoneNumber,
        fullName: auth.fullName,
        hasPin: auth.hasPin,
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
      });
    }
    setStatus('authenticated');
  }, []);

  const refreshUserProfile = useCallback(async () => {
    try {
      const me = await userApi.getMe();
      setUser(me);
      return me;
    } catch {
      return null;
    }
  }, []);

  const markPinConfigured = useCallback(() => {
    setUser((prev) => (prev ? { ...prev, hasPin: true } : prev));
  }, []);

  const logout = useCallback(async () => {
    isLoggingOutRef.current = true;
    try {
      await logoutSession();
    } finally {
      isLoggingOutRef.current = false;
      applyUnauthenticatedState();
    }
  }, [applyUnauthenticatedState]);

  return (
    <AuthContext.Provider
      value={{
        status,
        user,
        bootstrapError,
        completeAuth,
        refreshUserProfile,
        markPinConfigured,
        retryBootstrap: bootstrapAuth,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth phải được sử dụng bên trong AuthProvider');
  }
  return ctx;
}
