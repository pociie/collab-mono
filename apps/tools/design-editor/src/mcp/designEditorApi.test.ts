import { afterEach, describe, expect, it, vi } from 'vitest';
import { endDesignEditorToolSession, loadDesignEditorSnapshot } from './designEditorApi';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('loadDesignEditorSnapshot', () => {
  it('keeps durable conversations when an optional validation capability fails', async () => {
    const conversations = {
      conversations: {
        revision: 4,
        threadCount: 0,
        turnCount: 0,
        threads: [],
        sourceApplyAllowed: false,
        notes: [],
      },
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body)) as { tool: string };
        if (body.tool === 'designEditor.validateRun') {
          return new Response(
            JSON.stringify({
              ok: false,
              payload: {
                ok: false,
                summary: 'validation=pass, checks=31/31, schemaFailed=unknown.',
              },
            }),
            {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            },
          );
        }
        const data =
          body.tool === 'designEditor.getDesignConversations'
            ? conversations
            : body.tool === 'designEditor.discoverApps'
              ? { apps: [] }
              : {};
        return new Response(
          JSON.stringify({
            ok: true,
            payload: {
              ok: true,
              summary: `${body.tool} loaded`,
              data,
            },
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        );
      }),
    );

    const snapshot = await loadDesignEditorSnapshot({
      appId: 'agent-runtime-observer',
      runId: 'run-with-incomplete-validation',
      workspaceRoot: '/workspace',
    });

    expect(snapshot.conversations).toEqual(conversations);
    expect(snapshot.conversations?.conversations.revision).toBe(4);
    expect(snapshot.validation).toBeNull();
    expect(snapshot.loadFailures).toEqual([
      {
        capability: 'validation',
        message: 'validation=pass, checks=31/31, schemaFailed=unknown.',
      },
    ]);
  });
});

describe('endDesignEditorToolSession', () => {
  it('uses the cookie-bound same-origin logout endpoint without a browser bearer', async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(endDesignEditorToolSession()).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith('/api/tool-session/logout', {
      method: 'POST',
      credentials: 'include',
      headers: {},
      cache: 'no-store',
    });
  });
});
