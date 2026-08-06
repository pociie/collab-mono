import { HttpException, HttpStatus } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { RequestAuthority } from '../../../apps/components/generic-sub-domain/admin/application/security-control/request-authority.js';
import { RequestAuthorityHttpResolver } from '../../../apps/components/generic-sub-domain/admin/adapters/inbound/http/security/request-authority-http-resolver.js';
import { SecurityHttpPolicy } from '../../../apps/components/generic-sub-domain/admin/adapters/inbound/http/security/security-http-policy.js';
import {
  BoardHttpAuthorityResolver,
  BoardServiceIdentityVerifier,
} from '../../../apps/components/generic-sub-domain/board/adapters/inbound/http/security/board-http-authority.js';
import { BoardTrustedOriginPolicy } from '../../../apps/components/generic-sub-domain/board/adapters/inbound/http/security/trusted-origin.js';
import { authorizeReportRscRequest } from '../../../apps/components/generic-sub-domain/reporting/adapters/inbound/rsc/report-rsc-route.js';

const sourceModule = (specifier: string): Promise<Record<string, any>> => import(specifier);
const sourceUrl = (relativePath: string) => new URL(relativePath, import.meta.url).href;
const [
  adminControllerModule,
  invitationControllerModule,
  teamControllerModule,
  boardAuthorizationModule,
  workspaceControllerModule,
  reportHttpControllerModule,
] = await Promise.all([
  sourceModule(
    sourceUrl(
      '../../../apps/components/generic-sub-domain/admin/adapters/inbound/http/admin.controller.ts',
    ),
  ),
  sourceModule(
    sourceUrl(
      '../../../apps/components/generic-sub-domain/admin/adapters/inbound/http/invitation-administration.controller.ts',
    ),
  ),
  sourceModule(
    sourceUrl(
      '../../../apps/components/generic-sub-domain/admin/adapters/inbound/http/team.controller.ts',
    ),
  ),
  sourceModule(
    sourceUrl(
      '../../../apps/components/generic-sub-domain/board/adapters/inbound/http/security/board-authorization.service.ts',
    ),
  ),
  sourceModule(
    sourceUrl(
      '../../../apps/components/generic-sub-domain/board/adapters/inbound/http/workspace.controller.ts',
    ),
  ),
  sourceModule(
    sourceUrl('../../../apps/components/generic-sub-domain/reporting/report-http.controller.ts'),
  ),
]);
const { AdminController } = adminControllerModule;
const { InvitationAdministrationController } = invitationControllerModule;
const { TeamController } = teamControllerModule;
const { BoardAuthorizationService } = boardAuthorizationModule;
const { WorkspaceController } = workspaceControllerModule;
const { ReportHttpController } = reportHttpControllerModule;

const TRUSTED_ORIGIN = 'https://collab.example';
const SESSION_A = 'a'.repeat(48);
const SESSION_B = 'b'.repeat(48);
const SESSION_OUTSIDE = 'o'.repeat(48);
const SERVICE_TOKEN = 's'.repeat(48);

describe('Phase 7 direct HTTP and RSC authorization matrix', () => {
  it('[P0] re-resolves browser sessions, isolates principals, and rejects a revoked session', async () => {
    let revoked = false;
    const security = {
      resolveBrowserAuthority: vi.fn(async (token: string | undefined) => {
        if (token === SESSION_A && !revoked) return browser('principal-a', 'member');
        if (token === SESSION_B) return browser('principal-b', 'member');
        return undefined;
      }),
    };
    const resolver = new RequestAuthorityHttpResolver(security as never);

    await expect(resolver.resolve(httpRequest(SESSION_A))).resolves.toMatchObject({
      outcome: 'available',
      authority: { kind: 'browser', principalId: 'principal-a' },
    });
    await expect(resolver.resolve(httpRequest(SESSION_B))).resolves.toMatchObject({
      outcome: 'available',
      authority: { kind: 'browser', principalId: 'principal-b' },
    });

    revoked = true;
    await expect(resolver.resolve(httpRequest(SESSION_A))).resolves.toEqual({
      outcome: 'available',
      authority: { kind: 'public' },
    });
    await expect(resolver.resolve(httpRequest(SESSION_B))).resolves.toMatchObject({
      outcome: 'available',
      authority: { kind: 'browser', principalId: 'principal-b' },
    });
  });

  it('[P0] filters Team navigation and projects using current session authority', async () => {
    const authority = browser('principal-a', 'member');
    const queryBus = {
      execute: vi.fn(async query => {
        if (query.constructor.name === 'ReadTeamNavigationQuery') {
          return {
            activeTeamId: 'team-1',
            teams: [
              { id: 'team-1', name: 'Allowed' },
              { id: 'team-2', name: 'Hidden' },
            ],
          };
        }
        return {
          projects: [
            { id: 'project-1', name: 'Allowed' },
            { id: 'project-2', name: 'Hidden' },
          ],
        };
      }),
    };
    const controller = new TeamController(
      { execute: vi.fn() } as never,
      queryBus as never,
      fixedAdminAuthority(authority) as never,
      adminPolicy(),
    );

    await expect(controller.getNavigation({ headers: {} }, 'team-1')).resolves.toMatchObject({
      teams: [{ id: 'team-1' }],
    });
    await expect(controller.getDashboardSummary({ headers: {} }, 'team-1')).resolves.toMatchObject({
      projects: [{ id: 'project-1' }],
    });
  });

  it('[P0] requires exact Admin service identity and current OBO without browser fallback', async () => {
    const security = {
      resolveBrowserAuthority: vi.fn(async token =>
        token === SESSION_A ? browser('principal-a', 'member') : undefined,
      ),
    };
    const resolver = new RequestAuthorityHttpResolver(security as never, [
      {
        serviceId: 'chat-admin',
        audience: 'admin',
        token: SERVICE_TOKEN,
        capabilities: ['team:read'],
      },
    ]);
    const serviceHeaders = {
      'x-collab-service-id': 'chat-admin',
      'x-collab-service-audience': 'admin',
      'x-collab-service-token': SERVICE_TOKEN,
      'x-collab-on-behalf-of-session': SESSION_A,
    };

    await expect(resolver.resolve({ headers: serviceHeaders })).resolves.toMatchObject({
      outcome: 'available',
      authority: {
        kind: 'service',
        serviceId: 'chat-admin',
        audience: 'admin',
        capabilities: ['team:read'],
        onBehalfOf: { principalId: 'principal-a' },
      },
    });
    await expect(
      resolver.resolve({
        headers: {
          ...serviceHeaders,
          'x-collab-service-audience': 'board',
          cookie: `collab_session=${SESSION_A}`,
        },
      }),
    ).resolves.toEqual({ outcome: 'invalid-service' });

    const noCapability = new RequestAuthorityHttpResolver(security as never, [
      {
        serviceId: 'chat-admin',
        audience: 'admin',
        token: SERVICE_TOKEN,
        capabilities: [],
      },
    ]);
    const controller = new TeamController(
      { execute: vi.fn() } as never,
      { execute: vi.fn() } as never,
      noCapability,
      adminPolicy(),
    );
    await expectSafeHttp(
      controller.getDashboardSummary({ headers: serviceHeaders }, 'team-1'),
      403,
      'auth.forbidden',
      'admin',
    );
  });

  it('[P0] enforces exact Origin and independent storage:manage on Admin routes', async () => {
    const owner = browser('owner-user', 'owner');
    const storageAdmin = browser('storage-user', 'member', ['storage:manage']);
    const commandBus = { execute: vi.fn(async () => ({ adapter: 'obsidian' })) };
    const queryBus = { execute: vi.fn(async () => ({ adapter: 'obsidian' })) };
    const ownerController = new AdminController(
      commandBus as never,
      queryBus as never,
      fixedAdminAuthority(owner) as never,
      adminPolicy(),
    );
    const storageController = new AdminController(
      commandBus as never,
      queryBus as never,
      fixedAdminAuthority(storageAdmin) as never,
      adminPolicy(),
    );

    await expectSafeHttp(
      ownerController.getStorage({ headers: {} }),
      403,
      'auth.forbidden',
      'admin',
    );
    await expectSafeHttp(
      storageController.setStorage(
        { adapter: 'obsidian' },
        { headers: { origin: `${TRUSTED_ORIGIN}.evil` } },
      ),
      403,
      'auth.forbidden',
      'admin',
    );
    await expect(
      storageController.setStorage(
        { adapter: 'obsidian' },
        { headers: { origin: TRUSTED_ORIGIN } },
      ),
    ).resolves.toEqual({ adapter: 'obsidian' });
  });

  it('[P0] requires owner invitation authority and exact mutation Origin without leaking service detail', async () => {
    const issue = vi.fn(async session =>
      session === SESSION_A
        ? { outcome: 'available', value: { code: 'one-time-code' } }
        : { outcome: 'forbidden' },
    );
    const controller = new InvitationAdministrationController({ issue } as never, adminPolicy());
    const response = { setHeader: vi.fn() };

    await expectSafeHttp(
      controller.issue(
        'team-1',
        {},
        { headers: { cookie: `collab_session=${SESSION_A}`, origin: `${TRUSTED_ORIGIN}.evil` } },
        response,
      ),
      403,
      'auth.forbidden',
      'admin',
    );
    await expect(
      controller.issue(
        'team-1',
        {},
        { headers: { cookie: `collab_session=${SESSION_A}`, origin: TRUSTED_ORIGIN } },
        response,
      ),
    ).resolves.toEqual({ code: 'one-time-code' });
    expect(issue).toHaveBeenCalledWith(SESSION_A, 'team-1', {});
    expect(response.setHeader).toHaveBeenCalledWith('Cache-Control', 'private, no-store');
    await expectSafeHttp(
      controller.issue(
        'team-1',
        {},
        { headers: { cookie: `collab_session=${SESSION_B}`, origin: TRUSTED_ORIGIN } },
        response,
      ),
      403,
      'auth.forbidden',
      'admin',
    );
  });

  it('[P0] enforces exact Board Origin, observer read-only, and current service/OBO identity', async () => {
    const sessions = {
      read: vi.fn(async token => {
        if (token === SESSION_A) return browser('principal-a', 'observer');
        if (token === SESSION_B) return browser('principal-b', 'member');
        if (token === SESSION_OUTSIDE) {
          return {
            ...browser('principal-outside', 'member'),
            memberships: [{ teamId: 'team-2', role: 'member' as const, projectIds: ['project-2'] }],
          };
        }
        return undefined;
      }),
    };
    const resolver = new BoardHttpAuthorityResolver(
      sessions as never,
      new BoardServiceIdentityVerifier([
        { serviceId: 'chat-board', token: SERVICE_TOKEN, capabilities: ['workspace:read'] },
      ]),
    );
    const authorization = boardAuthorization(resolver);
    const controller = new WorkspaceController(
      { execute: vi.fn() } as never,
      { execute: vi.fn() } as never,
      authorization,
    );
    const validDocument = {
      teamId: 'team-1',
      projectId: 'project-1',
      workAreaId: 'work-1',
      title: 'Document',
      dueDate: '2026-08-05',
      markdown: '# Document',
    };

    await expectSafeHttp(
      controller.createDocument(validDocument, {
        headers: { cookie: `collab_session=${SESSION_A}`, origin: TRUSTED_ORIGIN },
      }),
      403,
      'auth.forbidden',
      'board',
    );
    await expectSafeHttp(
      controller.createDocument(validDocument, {
        headers: { cookie: `collab_session=${SESSION_B}`, origin: `${TRUSTED_ORIGIN}.evil` },
      }),
      403,
      'auth.forbidden',
      'board',
    );

    await expect(
      resolver.resolve({
        headers: {
          'x-collab-service-id': 'chat-board',
          'x-collab-service-audience': 'board',
          'x-collab-service-token': SERVICE_TOKEN,
          'x-collab-on-behalf-of-session': SESSION_B,
        },
      }),
    ).resolves.toMatchObject({
      kind: 'service',
      capabilities: ['workspace:read'],
      onBehalfOf: { principalId: 'principal-b' },
    });
    await expectSafeHttp(
      resolver.resolve({
        headers: {
          'x-collab-service-id': 'chat-board',
          'x-collab-service-audience': 'admin',
          'x-collab-service-token': SERVICE_TOKEN,
          cookie: `collab_session=${SESSION_B}`,
        },
      }),
      401,
      'internal-service.unauthorized',
      'board',
    );

    const noCapabilityResolver = new BoardHttpAuthorityResolver(
      sessions as never,
      new BoardServiceIdentityVerifier([
        { serviceId: 'chat-board', token: SERVICE_TOKEN, capabilities: [] },
      ]),
    );
    const noCapabilityController = new WorkspaceController(
      { execute: vi.fn() } as never,
      { execute: vi.fn() } as never,
      boardAuthorization(noCapabilityResolver),
    );
    await expectSafeHttp(
      noCapabilityController.getWorkspaceData('team-1', undefined, {
        headers: {
          'x-collab-service-id': 'chat-board',
          'x-collab-service-audience': 'board',
          'x-collab-service-token': SERVICE_TOKEN,
          'x-collab-on-behalf-of-session': SESSION_B,
        },
      }),
      403,
      'auth.forbidden',
      'board',
    );
    await expectSafeHttp(
      controller.getWorkspaceData('team-1', undefined, {
        headers: {
          'x-collab-service-id': 'chat-board',
          'x-collab-service-audience': 'board',
          'x-collab-service-token': SERVICE_TOKEN,
          'x-collab-on-behalf-of-session': SESSION_OUTSIDE,
        },
      }),
      404,
      'resource.not-found',
      'board',
    );
  });

  it('[P0] returns identical complete Board 404 shapes for missing and out-of-scope resources', async () => {
    const resolver = new BoardHttpAuthorityResolver(
      { read: vi.fn(async () => browser('principal-a', 'member')) } as never,
      new BoardServiceIdentityVerifier([]),
    );
    const controller = new WorkspaceController(
      { execute: vi.fn() } as never,
      { execute: vi.fn() } as never,
      boardAuthorization(resolver),
    );
    const request = { headers: { cookie: `collab_session=${SESSION_A}` } };

    const missing = await captureSafeHttp(controller.getMissionGoalsWorkspace('missing', request));
    const outside = await captureSafeHttp(controller.getMissionGoalsWorkspace('outside', request));
    expect(normalizeSafeHttp(missing)).toEqual(normalizeSafeHttp(outside));
    expect(normalizeSafeHttp(missing)).toEqual({
      status: 404,
      body: {
        code: 'resource.not-found',
        retryable: false,
        correlationId: 'board_<correlation>',
      },
    });
  });

  it('[P0] filters Board workspace data and keeps health public and diagnostics protected', async () => {
    const member = browser('principal-a', 'member');
    const resolver = new BoardHttpAuthorityResolver(
      { read: vi.fn(async () => member) } as never,
      new BoardServiceIdentityVerifier([]),
    );
    const queryBus = {
      execute: vi.fn(async query => {
        if (query.constructor.name === 'ReadWorkspaceHealthQuery') {
          return { ok: true, graphReady: true };
        }
        if (query.constructor.name === 'ReadWorkspaceDataQuery') {
          return {
            documents: [
              { id: 'd1', projectId: 'project-1' },
              { id: 'd2', projectId: 'project-2' },
            ],
            missions: [
              { id: 'm1', projectId: 'project-1' },
              { id: 'm2', projectId: 'project-2' },
            ],
          };
        }
        return { adapter: 'obsidian', revision: 'secret-revision', docs: [] };
      }),
    };
    const controller = new WorkspaceController(
      { execute: vi.fn() } as never,
      queryBus as never,
      boardAuthorization(resolver),
    );

    await expect(controller.health()).resolves.toEqual({ ok: true, graphReady: true });
    await expect(
      controller.getWorkspaceData('team-1', undefined, {
        headers: { cookie: `collab_session=${SESSION_A}` },
      }),
    ).resolves.toMatchObject({ documents: [{ id: 'd1' }], missions: [{ id: 'm1' }] });
    await expectSafeHttp(
      controller.getDiagnostics('team-1', {
        headers: { cookie: `collab_session=${SESSION_A}` },
      }),
      403,
      'auth.forbidden',
      'board',
    );
  });

  it('[P0] derives Reporting HTTP actors, requires exact Origin, and denies observer mutation', async () => {
    const commands: unknown[] = [];
    const controller = reportingHttpController({
      command: async command => {
        commands.push(command);
        return { revision: 7 };
      },
      subject: token =>
        token === SESSION_A
          ? reportSubject('principal-a', 'member')
          : token === SESSION_B
            ? reportSubject('principal-b', 'observer')
            : undefined,
    });
    const body = {
      reportId: 'report-1',
      teamId: 'team-1',
      missionId: 'mission-1',
      title: 'Report',
      sections: [],
      userId: 'attacker',
    };

    await expectSafeHttp(
      controller.deployMission(body, {
        headers: { cookie: `collab_session=${SESSION_A}`, origin: `${TRUSTED_ORIGIN}.evil` },
      }),
      403,
      'auth.forbidden',
      'reporting',
    );
    await expect(
      controller.deployMission(body, {
        headers: { cookie: `collab_session=${SESSION_A}`, origin: TRUSTED_ORIGIN },
      }),
    ).resolves.toEqual({ reportId: 'report-1', missionId: 'mission-1', revision: 7 });
    expect(commands[0]).toMatchObject({ input: { actor: { id: 'principal-a', kind: 'user' } } });
    expect(JSON.stringify(commands[0])).not.toContain('attacker');
    await expectSafeHttp(
      controller.deployMission(body, {
        headers: { cookie: `collab_session=${SESSION_B}`, origin: TRUSTED_ORIGIN },
      }),
      403,
      'auth.forbidden',
      'reporting',
    );
  });

  it('[P0] returns identical complete Reporting HTTP 404 shapes for missing and out-of-scope reports', async () => {
    const controller = reportingHttpController({
      query: async reportId =>
        reportId === 'missing'
          ? undefined
          : ({ report: { id: reportId, teamId: 'team-2' }, revision: 1 } as never),
      subject: () => reportSubject('principal-a', 'member'),
    });
    const request = { headers: { cookie: `collab_session=${SESSION_A}` } };

    const missing = await captureSafeHttp(controller.getReport('missing', request));
    const outside = await captureSafeHttp(controller.getReport('outside', request));
    expect(normalizeSafeHttp(missing)).toEqual(normalizeSafeHttp(outside));
    expect(normalizeSafeHttp(missing)).toEqual({
      status: 404,
      body: {
        code: 'resource.not-found',
        retryable: false,
        correlationId: 'reporting_<correlation>',
      },
    });
  });

  it('[P0] keeps Reporting RSC cookie/OBO authority and non-enumerating safe responses', async () => {
    const readReport = vi.fn(async (reportId, context) => {
      expect(context).toEqual({ onBehalfOfSession: SESSION_A });
      if (reportId === 'missing') return undefined;
      return { report: { id: reportId, teamId: 'team-2' }, revision: 1 } as never;
    });

    const anonymous = await authorizeReportRscRequest(
      new Request('http://local/report.rsc?teamId=team-1&reportId=missing'),
      { readReport },
    );
    expect(await normalizedResponse(anonymous as Response)).toEqual({
      status: 401,
      body: {
        code: 'auth.unauthenticated',
        retryable: false,
        correlationId: 'reporting_<correlation>',
      },
      cacheControl: 'private, no-store',
    });

    const missing = await authorizeReportRscRequest(rscRequest('missing'), { readReport });
    const outside = await authorizeReportRscRequest(rscRequest('outside'), { readReport });
    expect(await normalizedResponse(missing as Response)).toEqual(
      await normalizedResponse(outside as Response),
    );
  });
});

function adminPolicy(): SecurityHttpPolicy {
  return new SecurityHttpPolicy({
    authMode: 'session',
    trustedOrigins: [TRUSTED_ORIGIN],
    secureCookies: true,
  });
}

function browser(
  principalId: string,
  role: 'owner' | 'member' | 'observer',
  systemPermissions: readonly 'storage:manage'[] = [],
): Extract<RequestAuthority, { kind: 'browser' }> {
  return {
    kind: 'browser',
    sessionId: `session-${principalId}`,
    principalId,
    memberships: [{ teamId: 'team-1', role, projectIds: ['project-1'] }],
    systemPermissions,
  };
}

function fixedAdminAuthority(authority: RequestAuthority) {
  return { resolve: vi.fn(async () => ({ outcome: 'available' as const, authority })) };
}

function httpRequest(session: string) {
  return { headers: { cookie: `collab_session=${session}` } };
}

function boardAuthorization(resolver: BoardHttpAuthorityResolver) {
  const scopes = {
    resolve: vi.fn(async locator => {
      if (locator.missionId === 'missing') return undefined;
      if (locator.missionId === 'outside') return { teamId: 'team-2', projectId: 'project-2' };
      return { teamId: 'team-1', projectId: 'project-1' };
    }),
    resolveGraph: vi.fn(() => ({ teamId: 'team-1', projectId: 'project-1' })),
    resolveCurrentGraph: vi.fn(() => ({ teamId: 'team-1', projectId: 'project-1' })),
    missionIdsFor: vi.fn(async () => new Set(['mission-1'])),
    workAreaBelongsToProject: vi.fn(async () => true),
    goalBelongsToMission: vi.fn(async () => true),
    missionBelongsToDocument: vi.fn(async () => true),
  };
  return new BoardAuthorizationService(
    resolver,
    scopes as never,
    new BoardTrustedOriginPolicy([TRUSTED_ORIGIN]),
  );
}

function reportSubject(principalId: string, role: 'owner' | 'member' | 'observer') {
  return { principalId, memberships: [{ teamId: 'team-1', role }] };
}

function reportingHttpController(options: {
  readonly command?: (command: unknown) => Promise<unknown>;
  readonly query?: (reportId: string) => Promise<unknown>;
  readonly subject: (token: string) => ReturnType<typeof reportSubject> | undefined;
}) {
  return new ReportHttpController(
    { execute: vi.fn(options.command ?? (async () => ({ revision: 1 }))) } as never,
    {
      execute: vi.fn(async query =>
        options.query ? options.query((query as { reportId: string }).reportId) : undefined,
      ),
    } as never,
    { read: vi.fn(async token => options.subject(token)) } as never,
    {
      trustedOrigins: [TRUSTED_ORIGIN],
      adminOrigin: 'https://admin.internal',
      serviceIdentities: [],
    },
  );
}

async function captureSafeHttp(task: Promise<unknown>) {
  try {
    await task;
  } catch (error) {
    expect(error).toBeInstanceOf(HttpException);
    const exception = error as HttpException;
    return { status: exception.getStatus(), body: exception.getResponse() };
  }
  throw new Error('Expected safe HTTP failure');
}

async function expectSafeHttp(
  task: Promise<unknown>,
  status: number,
  code: string,
  prefix: 'admin' | 'board' | 'reporting',
) {
  const failure = normalizeSafeHttp(await captureSafeHttp(task));
  expect(failure).toEqual({
    status,
    body: { code, retryable: false, correlationId: `${prefix}_<correlation>` },
  });
}

function normalizeSafeHttp(value: { status: number; body: unknown }) {
  const body = value.body as Record<string, unknown>;
  expect(Object.keys(body).sort()).toEqual(['code', 'correlationId', 'retryable']);
  expect(body.correlationId).toMatch(/^(admin|board|reporting)_[0-9a-f-]+$/i);
  return {
    status: value.status,
    body: { ...body, correlationId: String(body.correlationId).replace(/_.+$/, '_<correlation>') },
  };
}

function rscRequest(reportId: string) {
  return new Request(`http://local/report.rsc?teamId=team-1&reportId=${reportId}`, {
    headers: { cookie: `collab_session=${SESSION_A}` },
  });
}

async function normalizedResponse(response: Response) {
  const body = (await response.json()) as Record<string, unknown>;
  expect(Object.keys(body).sort()).toEqual(['code', 'correlationId', 'retryable']);
  return {
    status: response.status,
    body: { ...body, correlationId: String(body.correlationId).replace(/_.+$/, '_<correlation>') },
    cacheControl: response.headers.get('cache-control'),
  };
}
