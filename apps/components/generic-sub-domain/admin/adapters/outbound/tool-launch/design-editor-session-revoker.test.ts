import { afterEach, describe, expect, it, vi } from 'vitest';
import { DesignEditorSessionRevoker } from './design-editor-session-revoker.js';
import { createHmac } from 'node:crypto';
import { createToolRevocationAuthPayload } from '@collab/app-tool-runtime';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('DesignEditorSessionRevoker', () => {
  it('sends only the credential revision to the internal Design Editor endpoint', async () => {
    vi.stubEnv('COLLAB_DESIGN_EDITOR_URL', 'http://127.0.0.1:5280');
    const fetchMock = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            ok: true,
            revokedSessions: 2,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(new DesignEditorSessionRevoker().revokeCredential('credential-1')).resolves.toBe(
      2,
    );
    expect(fetchMock).toHaveBeenCalledWith(
      'http://127.0.0.1:5280/api/tool-session/revoke-credential',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ credentialRevision: 'credential-1' }),
      }),
    );
    expect(JSON.stringify(fetchMock.mock.calls)).not.toContain('api-key');
  });

  it('signs the exact revocation request in the production broker profile', async () => {
    const secret = 'production-redemption-secret-at-least-32-bytes';
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('COLLAB_DESIGN_EDITOR_URL', 'https://design.example.test');
    vi.stubEnv('COLLAB_DESIGN_EDITOR_LAUNCH_REDEMPTION_SECRET', secret);
    const fetchMock = vi.fn<typeof fetch>(async () =>
      Response.json({ ok: true, revokedSessions: 1 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      new DesignEditorSessionRevoker().revokeCredential('credential-production-1'),
    ).resolves.toBe(1);
    const options = fetchMock.mock.calls[0]?.[1];
    const headers = options?.headers as Record<string, string>;
    const timestamp = headers['x-collab-tool-revocation-timestamp'];
    const payload = createToolRevocationAuthPayload({
      timestamp,
      toolOrigin: 'https://design.example.test',
      credentialRevision: 'credential-production-1',
    });
    expect(headers['x-collab-tool-revocation-signature']).toBe(
      `v1:${createHmac('sha256', secret).update(payload).digest('base64url')}`,
    );
    expect(JSON.stringify(headers)).not.toContain(secret);
  });

  it('fails closed before dispatch when production authentication is missing', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('COLLAB_DESIGN_EDITOR_URL', 'https://design.example.test');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(
      new DesignEditorSessionRevoker().revokeCredential('credential-production-1'),
    ).rejects.toThrow(/secret/u);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
