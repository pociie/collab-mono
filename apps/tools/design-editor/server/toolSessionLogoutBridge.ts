import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Connect } from 'vite';
import type { DesignEditorToolSessionRegistry } from './designEditorToolSessionRegistry';
import { designEditorSessionCookieName } from './designEditorToolSessionCookie';
import { requireAuthenticatedToolSession } from './authenticatedToolSession';

export function createToolSessionLogoutMiddleware(options: {
  registry: DesignEditorToolSessionRegistry;
  toolOrigin: string;
}): Connect.HandleFunction {
  return async (req: IncomingMessage, res: ServerResponse) => {
    if (req.method !== 'POST') {
      sendJson(res, 405, { ok: false, summary: 'Only POST is supported.' });
      return;
    }
    try {
      const sessionId = requireAuthenticatedToolSession(req, options.registry);
      const binding = options.registry.context(sessionId).binding;
      await options.registry.revoke(sessionId);
      clearSessionCookie(res, options.toolOrigin, binding);
      res.statusCode = 204;
      res.setHeader('Cache-Control', 'no-store');
      res.end();
    } catch (error) {
      sendJson(res, 401, {
        ok: false,
        summary: error instanceof Error ? error.message : 'Tool session is unavailable.',
      });
    }
  };
}

function clearSessionCookie(res: ServerResponse, toolOrigin: string, binding: string) {
  res.setHeader(
    'Set-Cookie',
    [
      `${designEditorSessionCookieName(binding)}=`,
      'Path=/',
      'Max-Age=0',
      'SameSite=Strict',
      'HttpOnly',
      ...(toolOrigin.startsWith('https:') ? ['Secure'] : []),
    ].join('; '),
  );
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}
