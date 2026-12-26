import { apiClient } from './http';
import type { WalletResponse } from '../types/api';

export const walletApi = {
  async getMyWallet(): Promise<WalletResponse> {
    const res = await apiClient.get<WalletResponse>('/wallets/me');
    return res.data;
  },
};
