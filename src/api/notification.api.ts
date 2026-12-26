import { apiClient } from './http';
import type { NotificationResponse, PageResponse } from '../types/api';
import { getApiBaseUrl } from '../utils/format';

export interface SseFrame {
  event: string;
  id?: string;
  data: string;
}

/**
 * Bộ tách khung SSE thuần túy trên chuỗi đã chuẩn hóa UTF-8.
 * Trả về danh sách các frame hoàn chỉnh và phần chuỗi dư còn dở chờ chunk kế tiếp.
 */
export function parseSseBuffer(rawBuffer: string): { frames: SseFrame[]; rest: string } {
  const normalized = rawBuffer.replace(/\r\n/g, '\n');
  const blocks = normalized.split('\n\n');
  const rest = blocks.pop() ?? '';
  const frames: SseFrame[] = [];

  for (const block of blocks) {
    if (!block.trim()) {
      continue;
    }
    let eventName = 'message';
    let id: string | undefined;
    const dataLines: string[] = [];

    for (const line of block.split('\n')) {
      if (!line || line.startsWith(':')) {
        continue;
      }
      const colonIdx = line.indexOf(':');
      const field = colonIdx === -1 ? line : line.slice(0, colonIdx);
      let value = colonIdx === -1 ? '' : line.slice(colonIdx + 1);
      if (value.startsWith(' ')) {
        value = value.slice(1);
      }

      if (field === 'event') {
        eventName = value;
      } else if (field === 'id') {
        id = value;
      } else if (field === 'data') {
        dataLines.push(value);
      }
    }

    if (dataLines.length > 0) {
      frames.push({
        event: eventName,
        id,
        data: dataLines.join('\n'),
      });
    }
  }

  return { frames, rest };
}

export class SseUnauthorizedError extends Error {
  constructor() {
    super('SSE Unauthorized (401)');
    this.name = 'SseUnauthorizedError';
  }
}

export interface SseStreamOptions {
  accessToken: string;
  signal: AbortSignal;
  onConnected?: () => void;
  onNotification: (notification: NotificationResponse) => void;
}

/**
 * Mở luồng SSE /notifications/stream bằng fetch + ReadableStream để đính kèm header Authorization
 * và giải mã UTF-8 an toàn theo chunk ({ stream: true }).
 */
export async function streamNotifications(options: SseStreamOptions): Promise<void> {
  const response = await fetch(`${getApiBaseUrl()}/notifications/stream`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${options.accessToken}`,
      Accept: 'text/event-stream',
    },
    signal: options.signal,
    cache: 'no-store',
  });

  if (response.status === 401) {
    throw new SseUnauthorizedError();
  }
  if (!response.ok || !response.body) {
    throw new Error(`Không thể kết nối luồng thông báo (HTTP ${response.status})`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  try {
    while (!options.signal.aborted) {
      const { value, done } = await reader.read();
      if (done) {
        buffer += decoder.decode();
        break;
      }
      buffer += decoder.decode(value, { stream: true });
      const parsed = parseSseBuffer(buffer);
      buffer = parsed.rest;

      for (const frame of parsed.frames) {
        handleFrame(frame, options);
      }
    }

    if (buffer.trim()) {
      const finalParsed = parseSseBuffer(`${buffer}\n\n`);
      for (const frame of finalParsed.frames) {
        handleFrame(frame, options);
      }
    }
  } finally {
    try {
      await reader.cancel();
    } catch {
      // Ignore already closed stream
    }
  }
}

function handleFrame(frame: SseFrame, options: SseStreamOptions): void {
  if (frame.event === 'connected') {
    options.onConnected?.();
    return;
  }
  if (frame.event === 'notification') {
    try {
      const payload = JSON.parse(frame.data) as NotificationResponse;
      options.onNotification(payload);
    } catch {
      // Ignore malformed notification JSON frame
    }
  }
}

export const notificationApi = {
  async getNotifications(page = 0, size = 20, unreadOnly = false): Promise<PageResponse<NotificationResponse>> {
    const res = await apiClient.get<PageResponse<NotificationResponse>>('/notifications', {
      params: { page, size, unreadOnly },
    });
    return res.data;
  },

  async getUnreadCount(): Promise<{ unreadCount: number }> {
    const res = await apiClient.get<{ unreadCount: number }>('/notifications/unread-count');
    return res.data;
  },

  async markAsRead(id: number): Promise<NotificationResponse> {
    const res = await apiClient.patch<NotificationResponse>(`/notifications/${id}/read`);
    return res.data;
  },

  async markAllAsRead(): Promise<{ updatedCount: number }> {
    const res = await apiClient.patch<{ updatedCount: number }>('/notifications/read-all');
    return res.data;
  },
};
