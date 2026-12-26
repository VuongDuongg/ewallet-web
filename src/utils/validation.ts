import axios from 'axios';
import type { ErrorResponse } from '../types/api';

export const VN_PHONE_REGEX = /^(\+84|0)[35789][0-9]{8}$/;
export const PIN_REGEX = /^[0-9]{6}$/;
export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
export const BANK_CODE_REGEX = /^[A-Z0-9_]{2,20}$/;
export const BANK_ACCOUNT_REGEX = /^[0-9]{6,20}$/;

export function isValidVnPhone(rawPhone: string): boolean {
  return VN_PHONE_REGEX.test(rawPhone.trim());
}

export interface ParsedApiError {
  status?: number;
  code?: string;
  message: string;
  isNetworkError: boolean;
}

export function extractApiError(error: unknown, fallbackMessage = 'Đã xảy ra lỗi, vui lòng thử lại'): ParsedApiError {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return {
        isNetworkError: true,
        message: 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng và thử lại.',
      };
    }
    const data = error.response.data as Partial<ErrorResponse> | undefined;
    return {
      status: error.response.status,
      code: data?.errorCode || data?.code,
      message: data?.message || fallbackMessage,
      isNetworkError: false,
    };
  }
  if (error instanceof Error && error.message) {
    return {
      isNetworkError: false,
      message: error.message,
    };
  }
  return {
    isNetworkError: false,
    message: fallbackMessage,
  };
}
