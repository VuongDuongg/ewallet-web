import axios from 'axios';
import type { AuthResponse, ErrorResponse } from '../types/api';
import { getApiBaseUrl } from '../utils/format';

export const VWALLET_REFRESH_TOKEN_KEY = 'vwallet_refresh_token';

/**
 * Axios instance tách riêng cho /auth/refresh và /auth/logout,
 * không gắn response interceptor auto-refresh để tránh vòng lặp vô hạn.
 */
export const refreshClient = axios.create({
  baseURL: getApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15_000,
});

let memoryAccessToken: string | null = null;
let inFlightRefreshPromise: Promise<string> | null = null;

type SessionListener = (event: { type: 'cleared' | 'updated' }) => void;
const listeners = new Set<SessionListener>();

export function subscribeSessionEvents(listener: SessionListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emitSessionEvent(type: 'cleared' | 'updated'): void {
  listeners.forEach((listener) => listener({ type }));
}

export function getAccessToken(): string | null {
  return memoryAccessToken;
}

export function getStoredRefreshToken(): string | null {
  try {
    return window.localStorage.getItem(VWALLET_REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setSessionTokens(accessToken: string, refreshToken: string): void {
  memoryAccessToken = accessToken;
  try {
    window.localStorage.setItem(VWALLET_REFRESH_TOKEN_KEY, refreshToken);
  } catch {
    // Ignore storage quota errors
  }
  emitSessionEvent('updated');
}

export function clearMemoryAccessTokenOnly(): void {
  memoryAccessToken = null;
}

export function clearSession(): void {
  memoryAccessToken = null;
  try {
    window.localStorage.removeItem(VWALLET_REFRESH_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
  emitSessionEvent('cleared');
}

export function shouldClearSessionOnAuthError(error: unknown): boolean {
  if (!axios.isAxiosError(error) || !error.response) {
    return false;
  }
  const { status, data } = error.response;
  if (status === 401) {
    return true;
  }
  if (status === 403) {
    const errData = data as Partial<ErrorResponse> | undefined;
    const code = errData?.errorCode || errData?.code;
    return code === 'USER_LOCKED';
  }
  return false;
}

/**
 * Làm mới Access Token theo cơ chế single-flight: mọi caller gọi đồng thời
 * (Axios interceptor, Auth bootstrap, SSE reconnect) đều dùng chung một Promise.
 * Luôn đọc lại refreshToken mới nhất từ localStorage ngay trước khi gọi API để tương thích multi-tab RTR.
 */
export function refreshSessionSingleFlight(): Promise<string> {
  if (inFlightRefreshPromise) {
    return inFlightRefreshPromise;
  }

  inFlightRefreshPromise = (async () => {
    const latestRefreshToken = getStoredRefreshToken();
    if (!latestRefreshToken) {
      clearSession();
      throw new Error('Không có refresh token khả dụng');
    }

    try {
      const response = await refreshClient.post<AuthResponse>('/auth/refresh', {
        refreshToken: latestRefreshToken,
      });
      const { accessToken, refreshToken } = response.data;
      setSessionTokens(accessToken, refreshToken);
      return accessToken;
    } catch (error) {
      if (shouldClearSessionOnAuthError(error)) {
        clearSession();
      }
      throw error;
    } finally {
      inFlightRefreshPromise = null;
    }
  })();

  return inFlightRefreshPromise;
}

export async function logoutSession(): Promise<void> {
  const accessToken = memoryAccessToken;
  const refreshToken = getStoredRefreshToken();

  try {
    if (accessToken || refreshToken) {
      await refreshClient.post(
        '/auth/logout',
        { refreshToken },
        {
          headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
        }
      );
    }
  } finally {
    clearSession();
  }
}
