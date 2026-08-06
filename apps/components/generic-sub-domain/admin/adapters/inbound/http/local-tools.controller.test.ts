import { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import type { RequestAuthority } from '../../../application/security-control/request-authority.js';
import type { LocalCliAuthService } from '../../outbound/personal-settings/local-cli-auth.service.js';
import { LocalToolsController } from './local-tools.controller.js';
import type { RequestAuthorityHttpResolver } from './security/request-authority-http-resolver.js';
import { SecurityHttpPolicy } from './security/security-http-policy.js';

describe('LocalToolsController authorization', () => {
  it('requires an opaque browser session for host-tool status', async () => {
    const controller = createController({ kind: 'public' });
    const error = await rejection(controller.cliStatus('codex', request()));
    expect(error.getStatus()).toBe(401);
    expect(error.getResponse()).toMatchObject({ code: 'auth.unauthenticated' });
  });

  it('rejects non-loopback Ollama probe targets before network access', async () => {
    const controller = createController(browser());
    const error = await rejection(controller.ollamaProbe('https://example.com', request()));
    expect(error.getStatus()).toBe(400);
    expect(error.getResponse()).toMatchObject({ code: 'request.invalid' });
  });

  it('requires exact Origin for host process mutations', async () => {
    const controller = createController(browser());
    const error = await rejection(controller.cliLogin('codex', request()));
    expect(error.getStatus()).toBe(403);
    expect(error.getResponse()).toMatchObject({ code: 'auth.forbidden' });
  });
});

function createController(authority: RequestAuthority): LocalToolsController {
  return new LocalToolsController(
    {} as LocalCliAuthService,
    {
      async resolve() {
        return { outcome: 'available', authority } as const;
      },
    } as unknown as RequestAuthorityHttpResolver,
    new SecurityHttpPolicy({
      authMode: 'session',
      trustedOrigins: ['http://localhost:5173'],
      secureCookies: false,
    }),
  );
}

function browser(): RequestAuthority {
  return {
    kind: 'browser',
    sessionId: 'session-1',
    principalId: 'user-1',
    memberships: [],
    systemPermissions: [],
  };
}

function request(headers: Record<string, string> = {}) {
  return { headers };
}

async function rejection(promise: Promise<unknown>): Promise<HttpException> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof HttpException) return error;
    throw error;
  }
  throw new Error('expected rejection');
}
