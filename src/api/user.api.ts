import { apiClient } from './http';
import type { UserLookupResponse, UserMeResponse } from '../types/api';

export const userApi = {
  async getMe(): Promise<UserMeResponse> {
    const res = await apiClient.get<UserMeResponse>('/users/me');
    return res.data;
  },

  async lookupByPhone(phone: string): Promise<UserLookupResponse> {
    const res = await apiClient.get<UserLookupResponse>('/users/lookup', {
      params: { phone },
    });
    return res.data;
  },

  async setupPin(payload: { pin: string; confirmPin: string }): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.post<{ success: boolean; message: string }>('/users/pin', payload);
    return res.data;
  },

  async changePin(payload: {
    currentPin: string;
    newPin: string;
    confirmNewPin: string;
  }): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.put<{ success: boolean; message: string }>('/users/pin', payload);
    return res.data;
  },
};
