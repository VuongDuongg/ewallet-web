export type TransactionType = 'TOPUP' | 'P2P_TRANSFER' | 'WITHDRAW';
export type TransactionStatus = 'PENDING' | 'COMPLETED' | 'FAILED';
export type WalletStatus = 'ACTIVE' | 'LOCKED' | 'CLOSED';
export type NotificationType =
  | 'TRANSFER_SENT'
  | 'TRANSFER_RECEIVED'
  | 'TOPUP_SUCCESS'
  | 'WITHDRAW_SUCCESS';
export type TopupClientType = 'MOBILE' | 'WEB';

export interface ErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  code?: string;
  errorCode?: string;
}

export interface AuthResponse {
  userId: number;
  phoneNumber: string;
  fullName: string;
  hasPin: boolean;
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
}

export interface LoginRequest {
  phoneNumber: string;
  password: string;
}

export interface RegisterRequest {
  phoneNumber: string;
  fullName: string;
  password: string;
}

export interface UserMeResponse {
  userId: number;
  phoneNumber: string;
  fullName: string;
  hasPin: boolean;
  status: string;
  createdAt: string;
}

export interface UserLookupResponse {
  phoneNumber: string;
  fullName: string;
  isSelf: boolean;
  canReceive: boolean;
}

export interface WalletResponse {
  id: number;
  walletId: number;
  userId: number;
  balance: number;
  currency: string;
  status: WalletStatus;
  updatedAt: string;
}

export interface TransferRequest {
  receiverPhone: string;
  amount: number;
  pin: string;
  description?: string;
}

export interface TransferResponse {
  success: boolean;
  transactionId: number;
  senderWalletId: number;
  receiverWalletId: number;
  amount: number;
  status: TransactionStatus;
  createdAt: string;
}

export interface TopupRequest {
  amount: number;
  description?: string;
  clientType?: TopupClientType;
}

export interface TopupResponse {
  transactionId: number;
  paymentUrl: string;
}

export interface VnpayReturnResponse {
  validSignature: boolean;
  transactionId?: string;
  responseCode?: string;
  success: boolean;
  message: string;
}

export interface DevSimulateIpnRequest {
  transactionId: number;
  success?: boolean;
}

export interface VnpayIpnResponse {
  RspCode: string;
  Message: string;
}

export interface WithdrawalRequest {
  bankCode: string;
  bankAccountNumber: string;
  accountHolderName: string;
  amount: number;
  pin: string;
  description?: string;
}

export interface WithdrawalResponse {
  success: boolean;
  withdrawalId: number;
  transactionId: number;
  bankCode: string;
  bankAccountNumber: string;
  accountHolderName: string;
  amount: number;
  status: TransactionStatus;
  bankRef: string;
  balanceAfter: number;
  createdAt: string;
}

export interface TransactionHistoryItemResponse {
  transactionId: number;
  type: TransactionType;
  status: TransactionStatus;
  direction: 'IN' | 'OUT' | string;
  amount: number;
  counterpartyPhone: string | null;
  counterpartyName: string | null;
  description: string | null;
  externalRef: string | null;
  createdAt: string;
}

export interface TransactionResponse {
  id: number;
  transactionId: number;
  senderWalletId: number;
  receiverWalletId: number;
  amount: number;
  type: TransactionType;
  status: TransactionStatus;
  description: string | null;
  externalRef: string | null;
  createdAt: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface QrGenerateRequest {
  type: 'STATIC' | 'DYNAMIC';
  amount?: number;
  description?: string;
}

export interface QrGenerateResponse {
  qrContent: string;
  type: 'STATIC' | 'DYNAMIC' | string;
  receiverPhone: string;
  receiverName: string;
  amount: number | null;
  description: string | null;
  expiresAt: string | null;
}

export interface QrParseRequest {
  qrContent: string;
}

export interface QrParseResponse {
  type: 'STATIC' | 'DYNAMIC' | string;
  receiverPhone: string;
  receiverName: string;
  amount: number | null;
  description: string | null;
  isSelf: boolean;
  canTransfer: boolean;
  expiresAt: string | null;
}

export interface NotificationResponse {
  id: number;
  transactionId: number | null;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}
