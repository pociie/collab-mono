import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { HttpException, HttpStatus } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SecurityTeamRecord } from '../../../application/security-control/ports/team-security-directory.js';
import { createAdminSecurityControlComposition } from '../../../composition/security-control/security-control.composition.js';
import type { AdminSecurityControlComposition } from '../../../composition/security-control/security-control.composition.js';
import { AuthController } from './auth.controller.js';

const TRUSTED_ORIGIN = 'http://admin.test';
const createdDirectories: string[] = [];
const createdCompositions: AdminSecurityControlComposition[] = [];

afterEach(() => {
  for (const composition of createdCompositions.splice(0)) composition.close();
  for (const directory of createdDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe('AuthController opaque session contract', () => {
  it('returns non-enumerating 404s for picker routes in session mode', async () => {
    const listTeams = vi.fn(async () => teams());
    const composition = harness('session', listTeams);
    const controller = new AuthController(composition.application, composition.httpPolicy);

    await expectHttpStatus(controller.listUsers(), HttpStatus.NOT_FOUND);
    await expectHttpStatus(
      controller.login(
        { userId: 'owner-user' },
        { headers: { origin: TRUSTED_ORIGIN } },
        response(),
      ),
      HttpStatus.NOT_FOUND,
    );
    expect(listTeams).not.toHaveBeenCalled();
  });

  it('issues an opaque HttpOnly cookie in dev-picker mode and preserves the user response', async () => {
    const composition = harness('dev-picker');
    const controller = new AuthController(composition.application, composition.httpPolicy);
    const output = response();

    await expect(
      controller.login({ userId: ' owner-user ' }, { headers: { origin: TRUSTED_ORIGIN } }, output),
    ).resolves.toMatchObject({
      authenticated: true,
      user: {
        userId: 'owner-user',
        displayName: 'Owner User',
        activeTeamIds: ['team-alpha'],
      },
    });

    const cookies = setCookies(output);
    const sessionCookie = cookies.find(cookie => cookie.startsWith('collab_session='));
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie).not.toContain('owner-user');
    expect(sessionCookie).toContain('Path=/');
    expect(sessionCookie).toContain('SameSite=Lax');
    expect(sessionCookie).toContain('HttpOnly');
    expect(Number(/Max-Age=(\d+)/.exec(sessionCookie ?? '')?.[1])).toBeLessThanOrEqual(120);
    expect(cookies).toContain('collab_user_id=; Path=/; Max-Age=0; SameSite=Lax; HttpOnly');
  });

  it('projects Team owner and storage administrator as independent capability axes', async () => {
    const composition = harness('dev-picker');
    const controller = new AuthController(composition.application, composition.httpPolicy);
    composition.securityControl.grantStorageManage('storage-admin', 'security-test');

    const owner = await login(controller, 'owner-user');
    const storageAdmin = await login(controller, 'storage-admin');

    expect(owner.projection).toMatchObject({
      memberships: [{ teamId: 'team-alpha', role: 'owner' }],
      capabilities: {
        system: [],
        teams: [
          {
            teamId: 'team-alpha',
            values: ['team:members:manage', 'team:invitations:manage'],
          },
        ],
      },
    });
    expect(storageAdmin.projection).toMatchObject({
      memberships: [{ teamId: 'team-alpha', role: 'member' }],
      capabilities: {
        system: ['storage:manage'],
        teams: [],
      },
    });
  });

  it('looks up opaque sessions, expires them server-side, and clears stale cookies', async () => {
    const clock = { now: new Date() };
    const composition = harness('dev-picker', undefined, clock);
    const controller = new AuthController(composition.application, composition.httpPolicy);
    const issued = await login(controller, 'owner-user');

    await expect(
      controller.getSession({ headers: { cookie: `collab_session=${issued.token}` } }, response()),
    ).resolves.toMatchObject({ authenticated: true, user: { userId: 'owner-user' } });

    clock.now = new Date(clock.now.getTime() + 121_000);
    const expiredResponse = response();
    await expect(
      controller.getSession(
        { headers: { cookie: `collab_session=${issued.token}` } },
        expiredResponse,
      ),
    ).resolves.toEqual({ authenticated: false });
    expect(setCookies(expiredResponse)[0]).toContain('collab_session=; Path=/; Max-Age=0');
  });

  it('revokes the server session before clearing the cookie on idempotent logout', async () => {
    const composition = harness('dev-picker');
    const controller = new AuthController(composition.application, composition.httpPolicy);
    const issued = await login(controller, 'owner-user');
    const logoutResponse = response();

    expect(
      controller.logout(
        {
          headers: {
            cookie: `collab_session=${issued.token}`,
            origin: TRUSTED_ORIGIN,
          },
        },
        logoutResponse,
      ),
    ).toEqual({ authenticated: false });
    expect(composition.securityControl.lookupNormalSession(issued.token)).toBeUndefined();
    expect(setCookies(logoutResponse)[0]).toContain('Max-Age=0');
  });

  it('serializes no session identifiers, cookie values, secret references, or raw errors', async () => {
    const composition = harness('dev-picker');
    const controller = new AuthController(composition.application, composition.httpPolicy);
    const issued = await login(controller, 'owner-user');
    const serialized = JSON.stringify(issued.projection);

    for (const forbidden of [
      'sessionId',
      'setupSessionId',
      'secretReference',
      'receiptId',
      'token',
      issued.token,
      'rawError',
      'details',
    ]) {
      expect(serialized).not.toContain(forbidden);
    }
  });

  it('rejects mutation origins by exact value without prefix or wildcard acceptance', async () => {
    const composition = harness('dev-picker');
    const controller = new AuthController(composition.application, composition.httpPolicy);

    await expectHttpCode(
      controller.login(
        { userId: 'owner-user' },
        { headers: { origin: `${TRUSTED_ORIGIN}.attacker.example` } },
        response(),
      ),
      HttpStatus.FORBIDDEN,
      'auth.forbidden',
    );
  });
});

function harness(
  authMode: 'session' | 'dev-picker',
  listTeams: (() => Promise<readonly SecurityTeamRecord[]>) | undefined = undefined,
  clock: { now: Date } = { now: new Date() },
): AdminSecurityControlComposition {
  const directory = mkdtempSync(join(tmpdir(), 'collab-admin-auth-'));
  createdDirectories.push(directory);
  const composition = createAdminSecurityControlComposition(
    {
      databasePath: join(directory, 'control.db'),
      authMode,
      trustedOrigins: [TRUSTED_ORIGIN],
      secureCookies: false,
      setupSessionTtlMs: 60_000,
      normalSessionTtlMs: 120_000,
      now: () => clock.now,
    },
    { listTeams: listTeams ?? (async () => teams()) },
  );
  createdCompositions.push(composition);
  return composition;
}

function teams(): readonly SecurityTeamRecord[] {
  return [
    {
      teamId: 'team-alpha',
      projectIds: ['project-b', 'project-a'],
      memberships: [
        {
          principalId: 'owner-user',
          displayName: 'Owner User',
          role: 'owner',
        },
        {
          principalId: 'storage-admin',
          displayName: 'Storage Admin',
          role: 'member',
        },
      ],
    },
  ];
}

function response() {
  return { setHeader: vi.fn<(name: string, value: string | readonly string[]) => void>() };
}

function setCookies(output: ReturnType<typeof response>): readonly string[] {
  const value = output.setHeader.mock.calls.find(([name]) => name === 'Set-Cookie')?.[1];
  if (!value) return [];
  return typeof value === 'string' ? [value] : value;
}

async function login(controller: AuthController, userId: string) {
  const output = response();
  const projection = await controller.login(
    { userId },
    { headers: { origin: TRUSTED_ORIGIN } },
    output,
  );
  const cookie = setCookies(output).find(value => value.startsWith('collab_session='));
  if (!cookie) throw new Error('Expected normal session cookie');
  const token = decodeURIComponent(cookie.slice('collab_session='.length).split(';')[0] ?? '');
  return { projection, token };
}

async function expectHttpStatus(promise: Promise<unknown>, status: HttpStatus): Promise<void> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(status);
    expect((error as HttpException).getResponse()).not.toContain('owner-user');
    return;
  }
  throw new Error('Expected HttpException');
}

async function expectHttpCode(
  promise: Promise<unknown>,
  status: HttpStatus,
  code: string,
): Promise<void> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(status);
    expect((error as HttpException).getResponse()).toMatchObject({ code });
    return;
  }
  throw new Error('Expected HttpException');
}
