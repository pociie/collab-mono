import type { IncomingMessage, ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Connect } from 'vite';
import {
  buildLiveSyncCommentDrafts,
  type LiveSyncCommentAnchor,
} from '../src/live-sync/liveSyncCommentDrafts';

interface BridgeOptions {
  repoRoot: string;
}

export function createLiveSyncCommentBridgeMiddleware(
  options: BridgeOptions,
): Connect.HandleFunction {
  return async (req: IncomingMessage, res: ServerResponse) => {
    if (req.method !== 'GET') {
      sendJson(res, 405, {
        ok: false,
        summary: 'Only GET is supported for live-sync comment drafts.',
      });
      return;
    }

    try {
      const comments = await readLiveSyncComments(options.repoRoot);
      const drafts = buildLiveSyncCommentDrafts(comments);
      sendJson(res, 200, {
        ok: true,
        summary: drafts.length
          ? `Loaded ${drafts.length} live-sync design comment drafts.`
          : 'No open live-sync design comments found.',
        data: {
          draftCount: drafts.length,
          drafts,
        },
      });
    } catch (error) {
      sendJson(res, 200, {
        ok: true,
        summary: error instanceof Error ? error.message : String(error),
        data: {
          draftCount: 0,
          drafts: [],
        },
      });
    }
  };
}

async function readLiveSyncComments(repoRoot: string): Promise<LiveSyncCommentAnchor[]> {
  const commentsPath = path.join(
    repoRoot,
    'apps/web/live-design-sync/.design-comments/comments.jsonl',
  );
  const content = await readFile(commentsPath, 'utf8');
  return content
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .map(parseCommentLine)
    .filter((comment): comment is LiveSyncCommentAnchor => Boolean(comment));
}

function parseCommentLine(line: string): LiveSyncCommentAnchor | null {
  try {
    const parsed = JSON.parse(line) as Record<string, unknown>;
    return {
      id: typeof parsed.id === 'string' ? parsed.id : undefined,
      ts: typeof parsed.ts === 'string' ? parsed.ts : undefined,
      route: typeof parsed.route === 'string' ? parsed.route : undefined,
      view: typeof parsed.view === 'string' ? parsed.view : undefined,
      module: typeof parsed.module === 'string' ? parsed.module : undefined,
      text: typeof parsed.text === 'string' ? parsed.text : undefined,
      comment: typeof parsed.comment === 'string' ? parsed.comment : undefined,
      status: typeof parsed.status === 'string' ? parsed.status : undefined,
    };
  } catch {
    return null;
  }
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload, null, 2));
}
