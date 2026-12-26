import { describe, expect, it } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { AxiosError, AxiosHeaders } from 'axios';
import { shouldRotateKeyOnError, useIdempotencyKey } from '../hooks/useIdempotencyKey';

function makeHttpError(status?: number) {
  if (status === undefined) {
    return new AxiosError('Network Error', 'ERR_NETWORK');
  }
  return new AxiosError(`HTTP ${status}`, 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    statusText: String(status),
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { status, message: 'err' },
  });
}

describe('useIdempotencyKey', () => {
  it('keeps key on network, 401, 409, and 5xx errors; rotates on other 4xx errors', () => {
    expect(shouldRotateKeyOnError(makeHttpError(undefined))).toBe(false);
    expect(shouldRotateKeyOnError(makeHttpError(401))).toBe(false);
    expect(shouldRotateKeyOnError(makeHttpError(409))).toBe(false);
    expect(shouldRotateKeyOnError(makeHttpError(500))).toBe(false);
    expect(shouldRotateKeyOnError(makeHttpError(503))).toBe(false);

    expect(shouldRotateKeyOnError(makeHttpError(400))).toBe(true);
    expect(shouldRotateKeyOnError(makeHttpError(404))).toBe(true);
    expect(shouldRotateKeyOnError(makeHttpError(429))).toBe(true);
  });

  it('rotates key when payload fingerprint changes or handleMutationError receives 400', () => {
    const { result, rerender } = renderHook(
      ({ fp }) => useIdempotencyKey(fp),
      { initialProps: { fp: '0987654321|50000|' } }
    );

    const initialKey = result.current.idempotencyKey;

    act(() => {
      result.current.handleMutationError(makeHttpError(503));
    });
    expect(result.current.idempotencyKey).toBe(initialKey);

    act(() => {
      result.current.handleMutationError(makeHttpError(400));
    });
    const after400Key = result.current.idempotencyKey;
    expect(after400Key).not.toBe(initialKey);

    rerender({ fp: '0987654321|100000|' });
    expect(result.current.idempotencyKey).not.toBe(after400Key);
  });
});
