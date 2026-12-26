import { apiClient } from './http';
import type {
  DevSimulateIpnRequest,
  PageResponse,
  TopupRequest,
  TopupResponse,
  TransactionHistoryItemResponse,
  TransactionResponse,
  TransactionStatus,
  TransactionType,
  VnpayIpnResponse,
  VnpayReturnResponse,
} from '../types/api';

export interface TransactionHistoryQuery {
  page?: number;
  size?: number;
  type?: TransactionType | '';
  status?: TransactionStatus | '';
  direction?: 'ALL' | 'IN' | 'OUT';
  from?: string;
  to?: string;
}

export const paymentApi = {
  async initiateTopup(payload: TopupRequest): Promise<TopupResponse> {
    const res = await apiClient.post<TopupResponse>('/payments/topup', {
      ...payload,
      clientType: 'WEB',
    });
    return res.data;
  },

  /**
   * Truyền nguyên window.location.search (không re-encode qua URLSearchParams)
   * để chữ ký vnp_SecureHash khớp chính xác khi Backend verifySignature.
   */
  async verifyVnpayReturn(rawSearch: string): Promise<VnpayReturnResponse> {
    const querySuffix = rawSearch.startsWith('?') ? rawSearch : `?${rawSearch}`;
    const res = await apiClient.get<VnpayReturnResponse>(`/payments/vnpay-return${querySuffix}`);
    return res.data;
  },

  async simulateDevIpn(payload: DevSimulateIpnRequest): Promise<VnpayIpnResponse> {
    const res = await apiClient.post<VnpayIpnResponse>('/payments/dev/simulate-ipn', payload);
    return res.data;
  },

  async getTransactions(query: TransactionHistoryQuery): Promise<PageResponse<TransactionHistoryItemResponse>> {
    const params: Record<string, string | number> = {
      page: query.page ?? 0,
      size: query.size ?? 15,
      direction: query.direction ?? 'ALL',
    };
    if (query.type) params.type = query.type;
    if (query.status) params.status = query.status;
    if (query.from) params.from = query.from;
    if (query.to) params.to = query.to;

    const res = await apiClient.get<PageResponse<TransactionHistoryItemResponse>>('/transactions', { params });
    return res.data;
  },

  async getTransactionById(transactionId: number): Promise<TransactionResponse> {
    const res = await apiClient.get<TransactionResponse>(`/transactions/${transactionId}`);
    return res.data;
  },
};
