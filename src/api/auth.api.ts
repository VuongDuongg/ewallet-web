import { apiClient, refreshClient } from './http-exports';
import type { AuthResponse, LoginRequest, RegisterRequest } from '../types/api';

export const authApi = {
  async login(payload: LoginRequest): Promise<AuthResponse> {
    const res = await refreshClient.post<AuthResponse>('/auth/login', payload);
    return res.data;
  },

  async register(payload: RegisterRequest): Promise<AuthResponse> {
    const res = await refreshClient.post<AuthResponse>('/auth/register', payload);
    return res.data;
  },

  async pingProtected(): Promise<void> {
    await apiClient.get('/users/me');
  },
};
