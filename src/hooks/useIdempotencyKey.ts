import { useCallback, useEffect, useRef, useState } from 'react';
import { extractApiError } from '../utils/validation';

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `web-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

/**
 * Quyết định giữ hoặc xoay vòng Idempotency-Key khi gọi API chuyển/rút tiền:
 * - Giữ nguyên key qua lỗi mạng, timeout, 401 (refresh), 409 conflict hoặc 5xx để có thể retry an toàn.
 * - Tạo key mới khi dữ liệu form thay đổi, khi thành công hoặc gặp lỗi 4xx nghiệp vụ/validation khác.
 */
export function shouldRotateKeyOnError(error: unknown): boolean {
  const parsed = extractApiError(error);
  if (parsed.isNetworkError || parsed.status === undefined) {
    return false;
  }
  if (parsed.status === 401 || parsed.status === 409 || parsed.status >= 500) {
    return false;
  }
  return parsed.status >= 400 && parsed.status < 500;
}

export function useIdempotencyKey(payloadFingerprint: string) {
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => generateIdempotencyKey());
  const prevFingerprintRef = useRef<string>(payloadFingerprint);

  useEffect(() => {
    if (prevFingerprintRef.current !== payloadFingerprint) {
      prevFingerprintRef.current = payloadFingerprint;
      setIdempotencyKey(generateIdempotencyKey());
    }
  }, [payloadFingerprint]);

  const rotateKey = useCallback(() => {
    setIdempotencyKey(generateIdempotencyKey());
  }, []);

  const handleMutationError = useCallback((error: unknown) => {
    if (shouldRotateKeyOnError(error)) {
      setIdempotencyKey(generateIdempotencyKey());
    }
  }, []);

  return {
    idempotencyKey,
    rotateKey,
    handleMutationError,
  };
}
