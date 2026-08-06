import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Connect } from 'vite';
import {
  type RedeemedDesignEditorToolLaunchLease,
  type DesignEditorToolSessionRegistry,
} from './designEditorToolSessionRegistry';
import { designEditorSessionCookieName } from './designEditorToolSessionCookie';
import { signToolSessionRedemption } from './toolSessionBrokerAuth';

export function createToolSessionProvisionMiddleware(options: {
  teamApi: string;
  toolOrigin: string;
  allowedWebOrigins: string[];
  registry: DesignEditorToolSessionRegistry;
  redemptionSecret?: string;
}): Connect.HandleFunction {
  return async (req: IncomingMessage, res: ServerResponse) => {
    const origin = req.headers.origin;
    if (!origin || !options.allowedWebOrigins.includes(origin)) {
      sendJson(res, 403, { ok: false, summary: 'Tool provisioning origin is not allowed.' });
      return;
    }
    applyCors(res, origin);
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { ok: false, summary: 'Only POST is supported.' });
      return;
    }

    try {
      const body = await readProvisionBody(req);
      const lease = await redeemLease(options, body.provisioningToken);
      if (lease.origin !== origin) {
        throw new Error('Tool launch lease browser origin does not match the provisioning origin.');
      }
      const session = options.registry.register(lease);
      const maxAge = Math.max(1, Math.floor((Date.parse(session.expiresAt) - Date.now()) / 1_000));
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader(
        'Set-Cookie',
        [
          `${designEditorSessionCookieName(session.binding)}=${encodeURIComponent(session.sessionId)}`,
          'Path=/',
          `Max-Age=${maxAge}`,
          'SameSite=Strict',
          'HttpOnly',
          ...(options.toolOrigin.startsWith('https:') ? ['Secure'] : []),
        ].join('; '),
      );
      sendJson(res, 200, {
        ok: true,
        session: {
          binding: session.binding,
          expiresAt: session.expiresAt,
          settingsRevision: lease.settingsRevision,
          configHash: session.configHash,
        },
      });
    } catch (error) {
      sendJson(res, 401, {
        ok: false,
        summary: error instanceof Error ? error.message : 'Tool provisioning failed.',
      });
    }
  };
}

async function redeemLease(
  options: { teamApi: string; toolOrigin: string; redemptionSecret?: string },
  provisioningToken: string,
): Promise<RedeemedDesignEditorToolLaunchLease> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5_000);
  try {
    const timestamp = String(Date.now());
    const authenticationHeaders = options.redemptionSecret
      ? {
          'x-collab-tool-redemption-timestamp': timestamp,
          'x-collab-tool-redemption-signature': signToolSessionRedemption({
            timestamp,
            toolOrigin: options.toolOrigin,
            provisioningToken,
            secret: options.redemptionSecret,
          }),
        }
      : {};
    const response = await fetch(`${options.teamApi}/team/tool-launch-sessions/redeem`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        'x-collab-tool-origin': options.toolOrigin,
        ...authenticationHeaders,
      },
      body: JSON.stringify({ provisioningToken }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error('Tool launch token is invalid, expired, or already used.');
    return (await response.json()) as RedeemedDesignEditorToolLaunchLease;
  } finally {
    clearTimeout(timer);
  }
}

async function readProvisionBody(req: IncomingMessage): Promise<{ provisioningToken: string }> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > 8_192) throw new Error('Tool provisioning request is too large.');
    chunks.push(buffer);
  }
  const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8')) as {
    provisioningToken?: unknown;
  };
  if (typeof parsed.provisioningToken !== 'string' || !parsed.provisioningToken.trim()) {
    throw new Error('Tool provisioning token is required.');
  }
  return { provisioningToken: parsed.provisioningToken };
}

function applyCors(res: ServerResponse, origin: string) {
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Vary', 'Origin');
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}
