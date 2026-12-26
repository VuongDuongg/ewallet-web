import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import {
  VWALLET_REFRESH_TOKEN_KEY,
  clearSession,
  getAccessToken,
  getStoredRefreshToken,
  logoutSession,
  refreshClient,
  refreshSessionSingleFlight,
  setSessionTokens,
} from '../auth/authStore';

function makeAxiosStatusError(status: number, code?: string) {
  return new AxiosError(
    `HTTP ${status}`,
    'ERR_BAD_REQUEST',
    undefined,
    undefined,
    {
      status,
      statusText: String(status),
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: code ? { status, code, errorCode: code, message: 'error' } : { status, message: 'error' },
    }
  );
}

describe('authStore (Multi-tab RTR & Single-Flight Refresh)', () => {
  beforeEach(() => {
    clearSession();
    vi.restoreAllMocks();
  });

  it('uses single-flight lock and reads latest refreshToken from localStorage', async () => {
    setSessionTokens('old-access', 'stale-refresh');
    window.localStorage.setItem(VWALLET_REFRESH_TOKEN_KEY, 'latest-tab-refresh');

    const postSpy = vi.spyOn(refreshClient, 'post').mockResolvedValue({
      data: {
        userId: 2,
        phoneNumber: '0901234567',
        fullName: 'Nguyen Van A',
        hasPin: true,
        accessToken: 'new-access',
        refreshToken: 'new-refresh',
        tokenType: 'Bearer',
        expiresIn: 900,
      },
    });

    const [t1, t2] = await Promise.all([refreshSessionSingleFlight(), refreshSessionSingleFlight()]);

    expect(t1).toBe('new-access');
    expect(t2).toBe('new-access');
    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(postSpy).toHaveBeenCalledWith('/auth/refresh', {
      refreshToken: 'latest-tab-refresh',
    });
    expect(getAccessToken()).toBe('new-access');
    expect(getStoredRefreshToken()).toBe('new-refresh');
  });

  it('keeps refreshToken in localStorage on 5xx or network error, clears only on 401 or 403 USER_LOCKED', async () => {
    setSessionTokens('access-1', 'refresh-1');

    // 503 Server Error -> must preserve refreshToken
    vi.spyOn(refreshClient, 'post').mockRejectedValueOnce(makeAxiosStatusError(503));
    await expect(refreshSessionSingleFlight()).rejects.toThrow();
    expect(getStoredRefreshToken()).toBe('refresh-1');

    // 409 Conflict -> must preserve refreshToken
    vi.spyOn(refreshClient, 'post').mockRejectedValueOnce(makeAxiosStatusError(409, 'CONFLICT'));
    await expect(refreshSessionSingleFlight()).rejects.toThrow();
    expect(getStoredRefreshToken()).toBe('refresh-1');

    // 403 USER_LOCKED -> must clear session
    vi.spyOn(refreshClient, 'post').mockRejectedValueOnce(makeAxiosStatusError(403, 'USER_LOCKED'));
    await expect(refreshSessionSingleFlight()).rejects.toThrow();
    expect(getStoredRefreshToken()).toBeNull();
    expect(getAccessToken()).toBeNull();
  });

  it('always clears memory and localStorage in finally during logout even if API fails with 401', async () => {
    setSessionTokens('access-1', 'refresh-1');
    const postSpy = vi.spyOn(refreshClient, 'post').mockRejectedValueOnce(makeAxiosStatusError(401));

    await expect(logoutSession()).rejects.toThrow();

    expect(postSpy).toHaveBeenCalledWith(
      '/auth/logout',
      { refreshToken: 'refresh-1' },
      { headers: { Authorization: 'Bearer access-1' } }
    );
    expect(getAccessToken()).toBeNull();
    expect(getStoredRefreshToken()).toBeNull();
  });
});
