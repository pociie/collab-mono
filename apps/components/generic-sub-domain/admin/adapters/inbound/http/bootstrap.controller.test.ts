import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { HttpException, HttpStatus } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { projectBootstrapStatus } from '../../../application/security-control/admin-security-application.service.js';
import type { AdminSecurityApplicationService } from '../../../application/security-control/admin-security-application.service.js';
import type { SecurityTeamRecord } from '../../../application/security-control/ports/team-security-directory.js';
import type { BootstrapProviderOperations } from '../../../application/security-control/ports/bootstrap-provider-operations.js';
import { createAdminSecurityControlComposition } from '../../../composition/security-control/security-control.composition.js';
import type { AdminSecurityControlComposition } from '../../../composition/security-control/security-control.composition.js';
import { SecurityHttpPolicy } from './security/security-http-policy.js';
import { BootstrapController } from './bootstrap.controller.js';

const TRUSTED_ORIGIN = 'http://admin.test';
const createdDirectories: string[] = [];
const createdCompositions: AdminSecurityControlComposition[] = [];

afterEach(() => {
  for (const composition of createdCompositions.splice(0)) composition.close();
  for (const directory of createdDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe('BootstrapController bounded setup contract', () => {
  it('projects all four coarse statuses without internal control fields', () => {
    const updatedAt = '2026-07-27T00:00:00.000Z';
    const projections = [
      projectBootstrapStatus({ state: 'uninitialized', revision: 9, updatedAt }),
      projectBootstrapStatus({
        state: 'configuring',
        revision: 10,
        updatedAt,
        resumable: true,
      }),
      projectBootstrapStatus({ state: 'ready', revision: 11, updatedAt }),
      projectBootstrapStatus({
        state: 'storage-error',
        revision: 12,
        updatedAt,
        retryable: true,
      }),
    ];

    expect(projections).toEqual([
      { state: 'uninitialized' },
      { state: 'configuring', resumable: true },
      { state: 'ready', accessMode: 'invitation' },
      { state: 'storage-error', retryable: true },
    ]);
    expect(
      projectBootstrapStatus({ state: 'ready', revision: 13, updatedAt }, 'dev-picker'),
    ).toEqual({ state: 'ready', accessMode: 'dev-picker' });
    const serialized = JSON.stringify(projections);
    for (const forbidden of ['revision', 'updatedAt', 'token', 'session', 'receipt', 'secret']) {
      expect(serialized).not.toContain(forbidden);
    }
  });

  it('claims once, sets a bounded path-scoped setup cookie, and resumes server state', () => {
    const composition = harness();
    const controller = new BootstrapController(composition.application, composition.httpPolicy);
    const output = response();
    const progress = controller.unlock(
      { bootstrapToken: 'bootstrap-secret' },
      { headers: { origin: TRUSTED_ORIGIN } },
      output,
    );

    expect(progress).toEqual({
      state: 'configuring',
      route: 'storage',
      storage: {
        configured: false,
        test: 'not-started',
        provision: 'not-started',
      },
    });
    const cookie = setupCookie(output);
    expect(cookie).toContain('Path=/bootstrap');
    expect(cookie).toContain('SameSite=Strict');
    expect(cookie).toContain('HttpOnly');
    const maximumAge = Number(/Max-Age=(\d+)/.exec(cookie)?.[1]);
    expect(maximumAge).toBeGreaterThan(0);
    expect(maximumAge).toBeLessThanOrEqual(60);

    const token = decodeURIComponent(
      cookie.slice('collab_setup_session='.length).split(';')[0] ?? '',
    );
    expect(
      controller.getSetup({ headers: { cookie: `collab_setup_session=${token}` } }, response()),
    ).toEqual(progress);
    expect(JSON.stringify(progress)).not.toContain(token);
  });

  it('returns generic bounded failures for invalid and concurrent unlock attempts', () => {
    const composition = harness();
    const controller = new BootstrapController(composition.application, composition.httpPolicy);

    expectHttpCode(
      () =>
        controller.unlock(
          { bootstrapToken: 'invalid-secret' },
          { headers: { origin: TRUSTED_ORIGIN } },
          response(),
        ),
      HttpStatus.FORBIDDEN,
      'bootstrap.token-rejected',
    );
    controller.unlock(
      { bootstrapToken: 'bootstrap-secret' },
      { headers: { origin: TRUSTED_ORIGIN } },
      response(),
    );
    expectHttpCode(
      () =>
        controller.unlock(
          { bootstrapToken: 'bootstrap-secret' },
          { headers: { origin: TRUSTED_ORIGIN } },
          response(),
        ),
      HttpStatus.CONFLICT,
      'bootstrap.phase-conflict',
    );
  });

  it('expires setup authority server-side and clears the path-scoped cookie', () => {
    const clock = { now: new Date() };
    const composition = harness(clock);
    const controller = new BootstrapController(composition.application, composition.httpPolicy);
    const unlockResponse = response();
    controller.unlock(
      { bootstrapToken: 'bootstrap-secret' },
      { headers: { origin: TRUSTED_ORIGIN } },
      unlockResponse,
    );
    const cookie = setupCookie(unlockResponse);
    const token = decodeURIComponent(
      cookie.slice('collab_setup_session='.length).split(';')[0] ?? '',
    );
    clock.now = new Date(clock.now.getTime() + 61_000);
    const setupResponse = response();

    expectHttpCode(
      () =>
        controller.getSetup(
          { headers: { cookie: `collab_setup_session=${token}` } },
          setupResponse,
        ),
      HttpStatus.UNAUTHORIZED,
      'bootstrap.setup-expired',
    );
    expect(setupCookie(setupResponse)).toContain(
      'collab_setup_session=; Path=/bootstrap; Max-Age=0',
    );
  });

  it('clears setup cookies on ready/conflicting state without exposing session identifiers', () => {
    const security = {
      lookupSetup: vi.fn(() => ({ outcome: 'phase-conflict' as const })),
    } as unknown as AdminSecurityApplicationService;
    const controller = new BootstrapController(
      security,
      new SecurityHttpPolicy({
        authMode: 'session',
        trustedOrigins: [TRUSTED_ORIGIN],
        secureCookies: true,
      }),
    );
    const output = response();

    expectHttpCode(
      () => controller.getSetup({ headers: { cookie: 'collab_setup_session=opaque' } }, output),
      HttpStatus.CONFLICT,
      'bootstrap.phase-conflict',
    );
    expect(setupCookie(output)).toBe(
      'collab_setup_session=; Path=/bootstrap; Max-Age=0; SameSite=Strict; HttpOnly; Secure',
    );
  });

  it('rejects missing, wildcard, and prefix origins exactly', () => {
    const composition = harness();
    const controller = new BootstrapController(composition.application, composition.httpPolicy);

    for (const origin of [undefined, '*', `${TRUSTED_ORIGIN}.attacker.example`]) {
      expectHttpCode(
        () =>
          controller.unlock(
            { bootstrapToken: 'bootstrap-secret' },
            { headers: { ...(origin ? { origin } : {}) } },
            response(),
          ),
        HttpStatus.FORBIDDEN,
        'auth.forbidden',
      );
    }
  });

  it('atomically completes bootstrap, issues the owner session, and replaces setup authority', async () => {
    const composition = harness(
      { now: new Date() },
      [
        {
          teamId: 'team-first',
          projectIds: ['project-first'],
          memberships: [
            {
              principalId: 'principal-first',
              displayName: 'First Administrator',
              role: 'owner',
            },
          ],
        },
      ],
      undefined,
      randomBytes(32).toString('base64'),
    );
    const controller = new BootstrapController(composition.application, composition.httpPolicy);
    const unlockResponse = response();
    controller.unlock(
      { bootstrapToken: 'bootstrap-secret' },
      { headers: { origin: TRUSTED_ORIGIN } },
      unlockResponse,
    );
    const setupToken = cookieValue(setupCookie(unlockResponse), 'collab_setup_session');
    const prepared = composition.bootstrapCoordination.prepare({
      setupSessionToken: setupToken,
      idempotencyKey: '0123456789abcdef012345',
      intent: {
        principalId: 'principal-first',
        principalDisplayName: 'First Administrator',
        teamId: 'team-first',
        teamName: 'First Team',
        teamHandle: 'first-team',
        projectId: 'project-first',
        projectName: 'First Project',
        storageProvider: 'notion',
        workAreaIds: ['planning'],
        storageConfigurationRevision: 1,
        storageSecretId: 'secret-storage-first',
      },
    });
    if (prepared.outcome !== 'created') throw new Error('Expected prepared operation');
    let operation = prepared.operation;
    for (const [step, receiptId] of [
      ['team-storage', 'receipt-team'],
      ['workspace-storage', 'receipt-workspace'],
      ['first-directory', 'receipt-directory'],
    ] as const) {
      const updated = composition.bootstrapCoordination.recordStep({
        operationId: operation.operationId,
        expectedRevision: operation.revision,
        step,
        state: 'succeeded',
        receiptId,
      });
      if (!updated) throw new Error(`Expected ${step} success`);
      operation = updated;
    }
    const completionResponse = response();

    const completion = await controller.complete(
      {
        operationId: operation.operationId,
        expectedRevision: operation.revision,
      },
      {
        headers: {
          origin: TRUSTED_ORIGIN,
          cookie: `collab_setup_session=${encodeURIComponent(setupToken)}`,
        },
      },
      completionResponse,
    );
    expect(completion).toMatchObject({
      session: {
        authenticated: true,
        user: { userId: 'principal-first' },
        capabilities: { system: ['storage:manage'] },
      },
      recoveryCode: expect.stringMatching(/^[A-Za-z0-9_-]{40,}$/),
    });
    expect(completion.recoveryCode).not.toContain('principal-first');
    expect(completionResponse.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');

    const cookies = completionResponse.setHeader.mock.calls.find(
      ([name]) => name === 'Set-Cookie',
    )?.[1];
    expect(Array.isArray(cookies) ? cookies : []).toHaveLength(3);
    const normalCookie = (cookies as readonly string[]).find(value =>
      value.startsWith('collab_session='),
    );
    const normalToken = cookieValue(normalCookie ?? '', 'collab_session');
    expect(normalToken).not.toContain('principal-first');
    expect(composition.securityControl.lookupNormalSession(normalToken)).toMatchObject({
      principalId: 'principal-first',
    });
    expect(cookies).toContain(
      'collab_setup_session=; Path=/bootstrap; Max-Age=0; SameSite=Strict; HttpOnly',
    );
    expect(composition.securityControl.readBootstrap()).toMatchObject({ state: 'ready' });
    expect(composition.securityControl.lookupSetupSession(setupToken)).toBeUndefined();
  });

  it('tests and stores a credential server-side, then coordinates all provider steps by handle', async () => {
    const credential = 'notion-secret-must-not-be-returned';
    const execute = vi.fn<BootstrapProviderOperations['execute']>(async step => ({
      ok: true,
      receiptId: `receipt-${step}`,
    }));
    const providers: BootstrapProviderOperations = {
      testStorage: vi.fn<BootstrapProviderOperations['testStorage']>(async () => ({
        ok: true,
        receiptId: 'receipt-storage-test',
      })),
      execute,
    };
    const composition = harness(
      { now: new Date() },
      [],
      providers,
      randomBytes(32).toString('base64'),
    );
    const controller = new BootstrapController(composition.application, composition.httpPolicy);
    const unlockResponse = response();
    controller.unlock(
      { bootstrapToken: 'bootstrap-secret' },
      { headers: { origin: TRUSTED_ORIGIN } },
      unlockResponse,
    );
    const setupToken = cookieValue(setupCookie(unlockResponse), 'collab_setup_session');
    const setupRequest = {
      headers: {
        origin: TRUSTED_ORIGIN,
        cookie: `collab_setup_session=${encodeURIComponent(setupToken)}`,
      },
    };

    const stored = await controller.testStorage(
      {
        provider: 'notion',
        credential,
        resourceKind: 'notion-parent',
        resourceId: 'notion-parent-explicit',
      },
      setupRequest,
      response(),
    );
    expect(stored).toMatchObject({
      provider: 'notion',
      configured: true,
      credentialStored: true,
      resource: {
        kind: 'notion-parent',
        resourceId: 'notion-parent-explicit',
      },
    });
    expect(JSON.stringify(stored)).not.toContain(credential);

    const progress = await controller.provisionDirectory(
      {
        idempotencyKey: '0123456789abcdef012345',
        principalId: 'principal-first',
        principalDisplayName: 'First Administrator',
        teamId: 'team-first',
        teamName: 'First Team',
        teamHandle: 'first-team',
        projectId: 'project-first',
        projectName: 'First Project',
        workAreaIds: ['planning'],
      },
      setupRequest,
      response(),
    );
    expect(progress).toMatchObject({
      state: 'prepared',
      summary: {
        principalDisplayName: 'First Administrator',
        teamName: 'First Team',
        projectName: 'First Project',
      },
      steps: {
        teamStorage: 'succeeded',
        workspaceStorage: 'succeeded',
        firstDirectory: 'succeeded',
      },
    });
    expect(execute).toHaveBeenCalledTimes(3);
    const providerCalls = JSON.stringify(execute.mock.calls);
    expect(providerCalls).not.toContain(credential);
    const secretId =
      composition.storageSecurityControl?.readConfiguration()?.secretReference.secretId;
    expect(secretId).toBeTruthy();
    expect(providerCalls).toContain(secretId);
    expect(composition.storageSecurityControl?.resolveCredential(secretId ?? '')).toBe(credential);
    expect(controller.getSetup(setupRequest, response())).toMatchObject({
      route: 'review',
      storage: {
        configured: true,
        test: 'succeeded',
        provision: 'succeeded',
      },
      operation: {
        operationId: progress.operationId,
        revision: progress.revision,
        state: 'prepared',
      },
    });
  });
});

function harness(
  clock: { now: Date } = { now: new Date() },
  teams: readonly SecurityTeamRecord[] = [],
  providers?: BootstrapProviderOperations,
  secretKey?: string,
): AdminSecurityControlComposition {
  const directory = mkdtempSync(join(tmpdir(), 'collab-admin-bootstrap-'));
  createdDirectories.push(directory);
  const composition = createAdminSecurityControlComposition(
    {
      databasePath: join(directory, 'control.db'),
      authMode: 'session',
      trustedOrigins: [TRUSTED_ORIGIN],
      secureCookies: false,
      setupSessionTtlMs: 60_000,
      normalSessionTtlMs: 120_000,
      bootstrapToken: 'bootstrap-secret',
      ...(secretKey
        ? {
            secretStore: {
              activeKeyVersion: 1,
              readableKeyVersions: [1],
              environment: { COLLAB_CONTROL_SECRET_KEY_V1: secretKey },
            },
          }
        : {}),
      now: () => clock.now,
    },
    { listTeams: async () => teams },
    providers,
  );
  createdCompositions.push(composition);
  return composition;
}

function cookieValue(cookie: string, name: string): string {
  const prefix = `${name}=`;
  if (!cookie.startsWith(prefix)) throw new Error(`Expected ${name} cookie`);
  return decodeURIComponent(cookie.slice(prefix.length).split(';')[0] ?? '');
}

function response() {
  return { setHeader: vi.fn<(name: string, value: string | readonly string[]) => void>() };
}

function setupCookie(output: ReturnType<typeof response>): string {
  const value = output.setHeader.mock.calls.find(([name]) => name === 'Set-Cookie')?.[1];
  if (typeof value === 'string') return value;
  return value?.[0] ?? '';
}

function expectHttpCode(operation: () => unknown, status: HttpStatus, code: string): void {
  try {
    operation();
  } catch (error) {
    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(status);
    expect((error as HttpException).getResponse()).toMatchObject({ code });
    const serialized = JSON.stringify((error as HttpException).getResponse());
    for (const forbidden of ['bootstrap-secret', 'setupSessionId', 'receiptId', 'details']) {
      expect(serialized).not.toContain(forbidden);
    }
    return;
  }
  throw new Error('Expected HttpException');
}
import { randomBytes } from 'node:crypto';
