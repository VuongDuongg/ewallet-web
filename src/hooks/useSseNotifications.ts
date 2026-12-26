import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SseUnauthorizedError, streamNotifications } from '../api/notification.api';
import { useAuth } from '../auth/AuthContext';
import {
  getAccessToken,
  getStoredRefreshToken,
  refreshSessionSingleFlight,
  shouldClearSessionOnAuthError,
} from '../auth/authStore';

/**
 * Kết nối luồng thông báo SSE khi đã đăng nhập:
 * - Tái sử dụng single-flight refresh nếu nhận 401.
 * - Backoff tăng dần khi mất mạng.
 * - Hủy ngay qua AbortController khi unmount/logout để không chiếm dụng giới hạn 5 emitter/user.
 */
export function useSseNotifications(): void {
  const { status } = useAuth();
  const queryClient = useQueryClient();
  const retryAttemptRef = useRef(0);

  useEffect(() => {
    if (status !== 'authenticated') {
      return;
    }

    let cancelled = false;
    let activeAbortController: AbortController | null = null;
    let reconnectTimer: number | null = null;

    const scheduleReconnect = () => {
      if (cancelled) {
        return;
      }
      const delayMs = Math.min(2000 * 2 ** retryAttemptRef.current, 30_000);
      retryAttemptRef.current = Math.min(retryAttemptRef.current + 1, 5);
      reconnectTimer = window.setTimeout(() => {
        void runLoop();
      }, delayMs);
    };

    const runLoop = async () => {
      if (cancelled) {
        return;
      }

      let token = getAccessToken();
      if (!token && getStoredRefreshToken()) {
        try {
          token = await refreshSessionSingleFlight();
        } catch (err) {
          if (shouldClearSessionOnAuthError(err)) {
            return;
          }
          scheduleReconnect();
          return;
        }
      }

      if (!token || cancelled) {
        return;
      }

      const controller = new AbortController();
      activeAbortController = controller;

      try {
        await streamNotifications({
          accessToken: token,
          signal: controller.signal,
          onConnected: () => {
            retryAttemptRef.current = 0;
          },
          onNotification: (notification) => {
            toast.success(notification.title, {
              description: notification.message,
              duration: 5000,
            });
            void queryClient.invalidateQueries({ queryKey: ['wallet'] });
            void queryClient.invalidateQueries({ queryKey: ['transactions'] });
            void queryClient.invalidateQueries({ queryKey: ['notifications'] });
            void queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
          },
        });

        if (!cancelled && !controller.signal.aborted) {
          scheduleReconnect();
        }
      } catch (error) {
        if (cancelled || controller.signal.aborted) {
          return;
        }
        if (error instanceof SseUnauthorizedError) {
          try {
            await refreshSessionSingleFlight();
            retryAttemptRef.current = 0;
            if (!cancelled) {
              void runLoop();
            }
          } catch (refreshError) {
            if (!shouldClearSessionOnAuthError(refreshError) && !cancelled) {
              scheduleReconnect();
            }
          }
          return;
        }
        scheduleReconnect();
      }
    };

    void runLoop();

    return () => {
      cancelled = true;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      activeAbortController?.abort();
    };
  }, [status, queryClient]);
}
