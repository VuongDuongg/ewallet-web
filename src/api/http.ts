import axios, { type InternalAxiosRequestConfig } from 'axios';
import {
  clearSession,
  getAccessToken,
  getStoredRefreshToken,
  refreshSessionSingleFlight,
  shouldClearSessionOnAuthError,
} from '../auth/authStore';
import { getApiBaseUrl } from '../utils/format';

export interface CustomAxiosRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
  _skipAuthRefresh?: boolean;
}

export const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20_000,
});

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as CustomAxiosRequestConfig | undefined;

    if (shouldClearSessionOnAuthError(error) && error.response?.status === 403) {
      clearSession();
      return Promise.reject(error);
    }

    if (
      !axios.isAxiosError(error) ||
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      originalRequest._skipAuthRefresh
    ) {
      return Promise.reject(error);
    }

    if (!getStoredRefreshToken()) {
      clearSession();
      return Promise.reject(error);
    }

    try {
      const nextAccessToken = await refreshSessionSingleFlight();
      originalRequest._retry = true;
      originalRequest.headers.Authorization = `Bearer ${nextAccessToken}`;
      return apiClient(originalRequest);
    } catch (refreshError) {
      return Promise.reject(refreshError);
    }
  }
);
