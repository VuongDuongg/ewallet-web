import type { TransactionStatus, TransactionType } from '../types/api';

const currencyFormatter = new Intl.NumberFormat('vi-VN');

export function formatVnd(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return '0 ₫';
  }
  return `${currencyFormatter.format(amount)} ₫`;
}

export function formatDateTime(isoString: string | null | undefined): string {
  if (!isoString) {
    return '—';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getTransactionTypeLabel(type: TransactionType | string): string {
  switch (type) {
    case 'TOPUP':
      return 'Nạp tiền VNPay';
    case 'P2P_TRANSFER':
      return 'Chuyển tiền P2P';
    case 'WITHDRAW':
      return 'Rút tiền ngân hàng';
    default:
      return type;
  }
}

export function getTransactionStatusLabel(status: TransactionStatus | string): string {
  switch (status) {
    case 'COMPLETED':
      return 'Thành công';
    case 'PENDING':
      return 'Đang chờ xử lý';
    case 'FAILED':
      return 'Thất bại';
    default:
      return status;
  }
}

export function getApiBaseUrl(): string {
  return (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');
}
