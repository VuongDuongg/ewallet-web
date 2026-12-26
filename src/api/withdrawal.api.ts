import { apiClient } from './http';
import type { WithdrawalRequest, WithdrawalResponse } from '../types/api';

export const withdrawalApi = {
  async withdraw(payload: WithdrawalRequest, idempotencyKey: string): Promise<WithdrawalResponse> {
    const res = await apiClient.post<WithdrawalResponse>('/withdrawals', payload, {
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
    });
    return res.data;
  },
};
