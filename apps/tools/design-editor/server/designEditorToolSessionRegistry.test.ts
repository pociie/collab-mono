import { afterEach, describe, expect, it } from 'vitest';
import type { IncomingMessage } from 'node:http';
import { DESIGN_EDITOR_IMAGE_LAUNCH_POLICY_SCHEMA_VERSION } from '@collab/app-tool-runtime';
import {
  DesignEditorToolSessionRegistry,
  type RedeemedDesignEditorToolLaunchLease,
} from './designEditorToolSessionRegistry';
import { designEditorSessionIdFromCookie } from './designEditorToolSessionCookie';
import { requireAuthenticatedToolSession } from './authenticatedToolSession';

const registries: DesignEditorToolSessionRegistry[] = [];

afterEach(async () => {
  await Promise.all(registries.splice(0).map(registry => registry.dispose()));
});

function lease(userId = 'user-1'): RedeemedDesignEditorToolLaunchLease {
  const now = Date.now();
  return {
    userId,
    origin: 'http://127.0.0.1:5173',
    toolId: 'design-editor',
    tenant: { teamId: 'team-a', projectId: 'project-a' },
    scope: { appId: 'agent-runtime-observer', runId: 'run-a' },
    settingsRevision: 'settings-1',
    imagePolicy: {
      schemaVersion: DESIGN_EDITOR_IMAGE_LAUNCH_POLICY_SCHEMA_VERSION,
      expectedPolicyRevision: 'settings-1',
      generator: {
        connectionRef: `connection:${userId}`,
        providerId: 'openai',
        modelId: 'image-model',
        quote: {
          currency: 'USD',
          unit: 'generator-candidate',
          unitCostMinor: 2,
          revision: 'operator-1',
        },
        quotaUnits: 12,
      },
      critic: { enabled: false },
      maxCostMinor: 24,
      timeoutMs: 180_000,
      updatedAt: new Date(now).toISOString(),
    },
    credential: {
      connectionRef: `connection:${userId}`,
      providerId: 'openai',
      secret: `sentinel-${userId}`,
      revision: 'credential-1',
    },
    expiresAt: new Date(now + 60_000).toISOString(),
    sessionExpiresAt: new Date(now + 60 * 60_000).toISOString(),
  };
}

describe('DesignEditorToolSessionRegistry', () => {
  it('creates opaque isolated sessions without exposing credential diagnostics', async () => {
    const registry = new DesignEditorToolSessionRegistry('/repo');
    registries.push(registry);
    const first = registry.register(lease('user-1'));
    const second = registry.register(lease('user-2'));

    expect(first.sessionId).not.toBe(second.sessionId);
    expect(first.binding).not.toBe(second.binding);
    expect(registry.diagnostics(first.sessionId)?.configHash).not.toBe(
      registry.diagnostics(second.sessionId)?.configHash,
    );
    expect(JSON.stringify(registry.diagnostics(first.sessionId))).not.toContain('sentinel-user-1');
    expect(registry.diagnostics(first.sessionId)?.configHash).not.toBe('text-only-session');
    await registry.revoke(first.sessionId);
    expect(registry.diagnostics(first.sessionId)).toBeUndefined();
  });

  it('hashes a no-image session canonically without using a shared fallback identity', () => {
    const registry = new DesignEditorToolSessionRegistry('/repo');
    registries.push(registry);
    const { imagePolicy: _policy, credential: _credential, ...textLease } = lease();
    const session = registry.register(textLease);
    const configHash = registry.diagnostics(session.sessionId)?.configHash;
    expect(configHash).toMatch(/^[a-f0-9]{64}$/u);
    expect(configHash).not.toBe('text-only-session');
  });

  it('closes every session pinned to a revoked credential revision', async () => {
    const registry = new DesignEditorToolSessionRegistry('/repo');
    registries.push(registry);
    const first = registry.register(lease('user-1'));
    const second = registry.register(lease('user-1'));

    await expect(registry.revokeCredential('credential-1')).resolves.toBe(2);
    expect(registry.diagnostics(first.sessionId)).toBeUndefined();
    expect(registry.diagnostics(second.sessionId)).toBeUndefined();
  });

  it('returns a redacted authenticated context and aborts it before child disposal', async () => {
    const registry = new DesignEditorToolSessionRegistry('/repo');
    registries.push(registry);
    const session = registry.register(lease('user-1'));
    const context = registry.context(session.sessionId);

    expect(context).toMatchObject({
      sessionId: session.sessionId,
      userId: 'user-1',
      origin: 'http://127.0.0.1:5173',
      teamId: 'team-a',
      projectId: 'project-a',
      scope: {
        appId: 'agent-runtime-observer',
        runId: 'run-a',
        workspaceRoot: '/repo',
      },
      settingsRevision: 'settings-1',
    });
    expect(JSON.stringify(context)).not.toContain('sentinel-user-1');
    expect(JSON.stringify(context)).not.toContain('connection:user-1');
    expect(context.signal.aborted).toBe(false);
    await registry.revoke(session.sessionId);
    expect(context.signal.aborted).toBe(true);
  });

  it('parses only the HttpOnly session cookie identity', () => {
    const binding = 'binding-abcdefghijklmnop';
    expect(
      designEditorSessionIdFromCookie(
        `other=x; collab_design_editor_session_${binding}=session-1`,
        binding,
      ),
    ).toBe('session-1');
    expect(
      designEditorSessionIdFromCookie(`collab_design_editor_session_${binding}=%E0%A4%A`, binding),
    ).toBeUndefined();
    expect(
      designEditorSessionIdFromCookie(
        'collab_design_editor_session_binding-qrstuvwxyz123456=session-2',
        binding,
      ),
    ).toBeUndefined();
  });

  it('keeps two same-origin popup sessions isolated by a non-secret binding selector', () => {
    const registry = new DesignEditorToolSessionRegistry('/repo');
    registries.push(registry);
    const first = registry.register(lease('user-1'));
    const second = registry.register(lease('user-2'));
    const cookie = [
      `collab_design_editor_session_${first.binding}=${first.sessionId}`,
      `collab_design_editor_session_${second.binding}=${second.sessionId}`,
    ].join('; ');
    const requestFor = (binding: string) =>
      ({
        headers: {
          cookie,
          'x-collab-design-editor-session-binding': binding,
        },
        url: '/api/design-editor',
      }) as unknown as IncomingMessage;

    expect(requireAuthenticatedToolSession(requestFor(first.binding), registry)).toBe(
      first.sessionId,
    );
    expect(requireAuthenticatedToolSession(requestFor(second.binding), registry)).toBe(
      second.sessionId,
    );
    expect(() =>
      requireAuthenticatedToolSession(
        {
          headers: {
            cookie: `collab_design_editor_session_${second.binding}=${second.sessionId}`,
            'x-collab-design-editor-session-binding': first.binding,
          },
          url: '/api/design-editor',
        } as unknown as IncomingMessage,
        registry,
      ),
    ).toThrow('missing or expired');
    expect(() =>
      requireAuthenticatedToolSession(requestFor('unknown-binding-abcdefghijkl'), registry),
    ).toThrow('missing or expired');
  });

  it('pins app/run/workspace scope and rejects cross-run reuse before child dispatch', () => {
    const registry = new DesignEditorToolSessionRegistry('/repo');
    registries.push(registry);
    const session = registry.register(lease('user-1'));

    expect(registry.resolveScope(session.sessionId)).toEqual({
      appId: 'agent-runtime-observer',
      runId: 'run-a',
      workspaceRoot: '/repo',
    });
    expect(() =>
      registry.resolveScope(session.sessionId, { appId: 'other-app', runId: 'run-a' }),
    ).toThrow('app scope mismatch');
    expect(() =>
      registry.resolveScope(session.sessionId, {
        appId: 'agent-runtime-observer',
        runId: 'run-b',
      }),
    ).toThrow('run scope mismatch');
  });

  it('binds a missing run once and does not allow it to change', () => {
    const registry = new DesignEditorToolSessionRegistry('/repo');
    registries.push(registry);
    const unboundLease = lease('user-1');
    delete unboundLease.scope.runId;
    const session = registry.register(unboundLease);

    expect(
      registry.resolveScope(session.sessionId, { runId: 'run-first' }, { allowRunBinding: true })
        .runId,
    ).toBe('run-first');
    expect(() =>
      registry.resolveScope(session.sessionId, { runId: 'run-second' }, { allowRunBinding: true }),
    ).toThrow('run scope mismatch');
  });
});
