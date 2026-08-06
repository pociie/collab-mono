import { Injectable } from '@nestjs/common';
import { createHmac } from 'node:crypto';
import { createToolRevocationAuthPayload } from '@collab/app-tool-runtime';

@Injectable()
export class DesignEditorSessionRevoker {
  async revokeCredential(credentialRevision: string): Promise<number> {
    const toolUrl = process.env.COLLAB_DESIGN_EDITOR_URL?.trim() || 'http://127.0.0.1:5180';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5_000);
    try {
      const headers = revocationHeaders({ toolUrl, credentialRevision });
      const response = await fetch(`${toolUrl}/api/tool-session/revoke-credential`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
          ...headers,
        },
        body: JSON.stringify({ credentialRevision }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error('Design Editor rejected credential session revocation.');
      const payload = (await response.json()) as { revokedSessions?: unknown };
      return typeof payload.revokedSessions === 'number' ? payload.revokedSessions : 0;
    } finally {
      clearTimeout(timer);
    }
  }
}

function revocationHeaders(input: {
  toolUrl: string;
  credentialRevision: string;
}): Record<string, string> {
  const configured = process.env.COLLAB_DESIGN_EDITOR_LAUNCH_BROKER_PROFILE?.trim();
  const profile =
    configured || (process.env.NODE_ENV === 'production' ? 'production' : 'development');
  if (profile === 'development') {
    return { 'x-collab-launch-broker': 'team-api-development' };
  }
  if (profile !== 'production') {
    throw new Error('Unsupported Design Editor launch broker profile.');
  }
  const secret = process.env.COLLAB_DESIGN_EDITOR_LAUNCH_REDEMPTION_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error('Production Design Editor launch redemption secret is not configured.');
  }
  const timestamp = String(Date.now());
  const payload = createToolRevocationAuthPayload({
    timestamp,
    toolOrigin: new URL(input.toolUrl).origin,
    credentialRevision: input.credentialRevision,
  });
  return {
    'x-collab-tool-revocation-timestamp': timestamp,
    'x-collab-tool-revocation-signature': `v1:${createHmac('sha256', secret)
      .update(payload)
      .digest('base64url')}`,
  };
}
