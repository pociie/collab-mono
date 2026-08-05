import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Connect } from 'vite';
import type { DesignEditorToolSessionRegistry } from './designEditorToolSessionRegistry';
import { verifyToolSessionRevocation } from './toolSessionBrokerAuth';

export function createToolSessionRevocationMiddleware(options: {
  registry: DesignEditorToolSessionRegistry;
  toolOrigin: string;
  brokerProfile?: string;
  redemptionSecret?: string;
}): Connect.HandleFunction {
  return async (req: IncomingMessage, res: ServerResponse) => {
    if (req.method !== 'POST') {
      sendJson(res, 403, { ok: false, summary: 'Tool session revocation is unavailable.' });
      return;
    }
    try {
      const body = await readBody(req);
      if (!isAuthorized(options, req, body.credentialRevision)) {
        sendJson(res, 403, { ok: false, summary: 'Tool session revocation is unavailable.' });
        return;
      }
      const revokedSessions = await options.registry.revokeCredential(body.credentialRevision);
      sendJson(res, 200, { ok: true, revokedSessions });
    } catch (error) {
      sendJson(res, 400, {
        ok: false,
        summary: error instanceof Error ? error.message : 'Invalid revocation request.',
      });
    }
  };
}

function isAuthorized(
  options: {
    toolOrigin: string;
    brokerProfile?: string;
    redemptionSecret?: string;
  },
  req: IncomingMessage,
  credentialRevision: string,
): boolean {
  const profile = options.brokerProfile ?? 'development';
  if (profile === 'development') {
    return (
      req.headers['x-collab-launch-broker'] === 'team-api-development' &&
      isLoopback(req.socket.remoteAddress)
    );
  }
  if (profile !== 'production') return false;
  return verifyToolSessionRevocation({
    timestamp: singleHeader(req.headers['x-collab-tool-revocation-timestamp']),
    signature: singleHeader(req.headers['x-collab-tool-revocation-signature']),
    toolOrigin: options.toolOrigin,
    credentialRevision,
    secret: options.redemptionSecret,
  });
}

function singleHeader(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? undefined : value;
}

async function readBody(req: IncomingMessage): Promise<{ credentialRevision: string }> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > 8_192) throw new Error('Revocation request is too large.');
    chunks.push(buffer);
  }
  const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8')) as {
    credentialRevision?: unknown;
  };
  if (typeof parsed.credentialRevision !== 'string' || !parsed.credentialRevision.trim()) {
    throw new Error('credentialRevision is required.');
  }
  return { credentialRevision: parsed.credentialRevision };
}

function isLoopback(address: string | undefined) {
  return address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1';
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}
