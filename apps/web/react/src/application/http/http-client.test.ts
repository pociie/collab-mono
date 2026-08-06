import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpJson } from './http-client.js';

describe('httpJson error boundaries', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('does not expose an upstream response when bounded copy is supplied', async () => {
    const sensitiveUpstreamMessage = 'credential=never-render-this';
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: sensitiveUpstreamMessage }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );

    await expect(
      httpJson('/storage/status', { errorMessage: '저장소 상태를 확인하지 못했습니다.' }),
    ).rejects.toMatchObject({ message: '저장소 상태를 확인하지 못했습니다.' });
  });
});
