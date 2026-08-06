import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Connect } from 'vite';
import {
  compileDesignImagePromptPlan,
  type DesignImagePromptPlanRequest,
} from './designImagePromptPlan';
import {
  InvalidDesignEditorToolSessionError,
  type DesignEditorToolSessionRegistry,
} from './designEditorToolSessionRegistry';
import { requireAuthenticatedToolSession } from './authenticatedToolSession';

export function createDesignImagePromptBridgeMiddleware(
  options: {
    sessionRegistry?: DesignEditorToolSessionRegistry;
  } = {},
): Connect.HandleFunction {
  return async (req: IncomingMessage, res: ServerResponse) => {
    if (req.method !== 'POST') {
      sendJson(res, 405, {
        ok: false,
        summary: 'Only POST is supported for Design Editor image prompt planning.',
      });
      return;
    }
    try {
      if (options.sessionRegistry) {
        requireAuthenticatedToolSession(req, options.sessionRegistry);
      }
      const body = await readJsonBody<DesignImagePromptPlanRequest>(req);
      sendJson(res, 200, {
        ok: true,
        imagePromptPlan: compileDesignImagePromptPlan(body),
      });
    } catch (error) {
      sendJson(res, error instanceof InvalidDesignEditorToolSessionError ? 401 : 400, {
        ok: false,
        summary: error instanceof Error ? error.message : String(error),
      });
    }
  };
}

async function readJsonBody<T>(req: IncomingMessage): Promise<T> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > 512 * 1024) throw new Error('Design image prompt request is too large.');
    chunks.push(buffer);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return (raw ? JSON.parse(raw) : {}) as T;
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload, null, 2));
}
