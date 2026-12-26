import { apiClient } from './http';
import type { TransferRequest, TransferResponse } from '../types/api';

export const transferApi = {
  async transfer(payload: TransferRequest, idempotencyKey: string): Promise<TransferResponse> {
    const res = await apiClient.post<TransferResponse>('/transfers', payload, {
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
    });
    return res.data;
  },
};
