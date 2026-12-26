import { apiClient } from './http';
import type { QrGenerateRequest, QrGenerateResponse, QrParseRequest, QrParseResponse } from '../types/api';

export const qrApi = {
  async generate(payload: QrGenerateRequest): Promise<QrGenerateResponse> {
    const res = await apiClient.post<QrGenerateResponse>('/qr/generate', payload);
    return res.data;
  },

  async parse(payload: QrParseRequest): Promise<QrParseResponse> {
    const res = await apiClient.post<QrParseResponse>('/qr/parse', payload);
    return res.data;
  },
};
