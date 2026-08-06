import { describe, expect, it, vi } from 'vitest';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Connect } from 'vite';
import { createDesignEditorBrowsingContextHeadersMiddleware } from './designEditorBrowsingContextHeaders';

describe('Design Editor browsing-context headers', () => {
  it('denies embedding and unnecessary browser capabilities on every response', () => {
    const headers = new Map<string, string>();
    const next = vi.fn();
    const middleware =
      createDesignEditorBrowsingContextHeadersMiddleware() as Connect.NextHandleFunction;
    middleware(
      {} as IncomingMessage,
      {
        setHeader(name: string, value: string) {
          headers.set(name.toLowerCase(), value);
          return this;
        },
      } as ServerResponse,
      next,
    );

    expect(headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
    expect(headers.get('x-frame-options')).toBe('DENY');
    expect(headers.get('referrer-policy')).toBe('no-referrer');
    expect(headers.get('permissions-policy')).toContain('camera=()');
    expect(headers.get('origin-agent-cluster')).toBe('?1');
    expect(headers.get('cross-origin-opener-policy')).toBe('same-origin');
    expect(next).toHaveBeenCalledOnce();
  });
});
