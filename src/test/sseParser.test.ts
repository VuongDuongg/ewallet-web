import { describe, expect, it } from 'vitest';
import { parseSseBuffer } from '../api/notification.api';

describe('SSE UTF-8 chunked decoder & parser', () => {
  it('decodes multi-byte Vietnamese text split mid-character across chunks cleanly', () => {
    const sseText =
      'event: notification\nid: 88\ndata: {"id":88,"title":"Nhận tiền thành công","message":"Bạn đã nhận 150,000 VND"}\n\n';
    const bytes = new TextEncoder().encode(sseText);

    // Cắt đôi ngay giữa ký tự UTF-8 đa byte tiếng Việt ("Nhận" / "Bạn")
    const splitIndex = sseText.indexOf('Nh') + 4;
    const chunk1 = bytes.slice(0, splitIndex);
    const chunk2 = bytes.slice(splitIndex);

    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    buffer += decoder.decode(chunk1, { stream: true });
    buffer += decoder.decode(chunk2, { stream: true });
    buffer += decoder.decode();

    const { frames, rest } = parseSseBuffer(buffer);
    expect(rest).toBe('');
    expect(frames).toHaveLength(1);
    expect(frames[0].event).toBe('notification');
    expect(frames[0].id).toBe('88');

    const payload = JSON.parse(frames[0].data) as { title: string; message: string };
    expect(payload.title).toBe('Nhận tiền thành công');
    expect(payload.message).toBe('Bạn đã nhận 150,000 VND');
  });
});
