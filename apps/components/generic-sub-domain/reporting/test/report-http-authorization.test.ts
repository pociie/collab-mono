import { HttpException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { ReportHttpController } from '../report-http.controller.js';
import type { ReportRecord, ReportSessionAuthorityReader } from '../index.js';
import { ReportSafeHttpExceptionFilter } from '../adapters/inbound/http/report-http-security.js';

const SESSION = 'normal-session-that-is-long-enough-1234567890';
const request = (origin?: string) => ({
  headers: {
    cookie: `collab_session=${SESSION}`,
    ...(origin ? { origin } : {}),
  },
});

describe('Report HTTP authorization', () => {
  it('derives deploy actor from Admin and ignores a legacy body userId', async () => {
    const execute = vi.fn().mockResolvedValue(record('team-1'));
    const controller = createController('member', execute, vi.fn());
    await expect(
      controller.deployMission(
        {
          reportId: 'report-1',
          teamId: 'team-1',
          missionId: 'mission-1',
          title: 'Report',
          sections: [],
          userId: 'attacker',
        } as never,
        request('https://collab.example'),
      ),
    ).resolves.toMatchObject({ revision: 1 });
    expect(execute.mock.calls[0]?.[0].input).toMatchObject({
      teamId: 'team-1',
      actor: { id: 'principal-1', kind: 'user' },
    });
  });

  it('rejects originless and near-match origins before browser mutation', async () => {
    const controller = createController('member', vi.fn(), vi.fn());
    for (const origin of [undefined, 'https://collab.example.attacker']) {
      await expect(controller.deployMission({} as never, request(origin))).rejects.toMatchObject({
        status: 403,
      });
    }
  });

  it('allows observer reads but rejects observer writes with safe DTOs', async () => {
    const query = vi.fn().mockResolvedValue(record('team-1'));
    const controller = createController('observer', vi.fn(), query);
    await expect(controller.getReport('report-1', request())).resolves.toMatchObject({
      revision: 1,
    });
    await expectSafeException(
      controller.deployMission(
        {
          reportId: 'report-1',
          teamId: 'team-1',
          missionId: 'mission-1',
          title: 'Report',
          sections: [],
        },
        request('https://collab.example'),
      ),
      403,
      'auth.forbidden',
    );
  });

  it('converges missing and cross-team reports on resource.not-found', async () => {
    const missing = createController('member', vi.fn(), vi.fn().mockResolvedValue(undefined));
    const crossTeam = createController(
      'member',
      vi.fn(),
      vi.fn().mockResolvedValue(record('team-2')),
    );
    await expectSafeException(missing.getReport('missing', request()), 404, 'resource.not-found');
    await expectSafeException(
      crossTeam.getReport('report-2', request()),
      404,
      'resource.not-found',
    );
  });

  it('denies missing or invalid normal sessions without consulting caller claims', async () => {
    const sessions: ReportSessionAuthorityReader = { read: vi.fn().mockResolvedValue(undefined) };
    const controller = new ReportHttpController(
      { execute: vi.fn() } as never,
      { execute: vi.fn() } as never,
      sessions,
      security(),
    );
    await expectSafeException(
      controller.getReport('report-1', { headers: { 'x-user-id': 'principal-1' } }),
      401,
      'auth.unauthenticated',
    );
  });

  it('globally redacts unexpected HTTP exceptions into the safe DTO shape', () => {
    const json = vi.fn();
    const statusResponse = vi.fn(() => ({ json }));
    const host = {
      switchToHttp: () => ({ getResponse: () => ({ status: statusResponse }) }),
    };
    new ReportSafeHttpExceptionFilter().catch(new Error('raw token=/secret/path'), host as never);
    expect(statusResponse).toHaveBeenCalledWith(500);
    const body = json.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(body).toMatchObject({ code: 'service.unavailable', retryable: false });
    expect(body['correlationId']).toMatch(/^reporting_/);
    expect(JSON.stringify(body)).not.toContain('/secret/path');
    expect(Object.keys(body).sort()).toEqual(['code', 'correlationId', 'retryable']);
  });

  it('keeps the health response compatible and fails closed when PostgreSQL is unavailable', async () => {
    const healthy = createController('member', vi.fn(), vi.fn(), true);
    const unavailable = createController('member', vi.fn(), vi.fn(), false);

    await expect(healthy.health()).resolves.toEqual({ ok: true });
    await expectSafeException(unavailable.health(), 503, 'service.unavailable', true);
  });

  it('regenerates malicious HttpException bodies instead of trusting safe-looking fields', () => {
    const json = vi.fn();
    const statusResponse = vi.fn(() => ({ json }));
    const host = {
      switchToHttp: () => ({ getResponse: () => ({ status: statusResponse }) }),
    };
    new ReportSafeHttpExceptionFilter().catch(
      new HttpException(
        {
          code: 'attacker.raw-code',
          retryable: false,
          correlationId: 'reporting_attacker',
          raw: 'token=/secret/path',
        },
        403,
      ),
      host as never,
    );
    expect(statusResponse).toHaveBeenCalledWith(403);
    const body = json.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(body).toMatchObject({ code: 'auth.forbidden', retryable: false });
    expect(body['correlationId']).toMatch(/^reporting_/);
    expect(body['correlationId']).not.toBe('reporting_attacker');
    expect(JSON.stringify(body)).not.toContain('/secret/path');
    expect(Object.keys(body).sort()).toEqual(['code', 'correlationId', 'retryable']);
  });
});

function createController(
  role: 'owner' | 'member' | 'observer',
  command: ReturnType<typeof vi.fn>,
  query: ReturnType<typeof vi.fn>,
  databaseReady?: boolean,
) {
  const sessions: ReportSessionAuthorityReader = {
    read: vi.fn().mockResolvedValue({
      principalId: 'principal-1',
      memberships: [{ teamId: 'team-1', role }],
    }),
  };
  const database =
    databaseReady === undefined ? undefined : { isReady: vi.fn().mockResolvedValue(databaseReady) };
  return new ReportHttpController(
    { execute: command } as never,
    { execute: query } as never,
    sessions,
    security(),
    database as never,
  );
}

function security() {
  return {
    trustedOrigins: ['https://collab.example'],
    adminOrigin: 'https://admin.internal',
    serviceIdentities: [],
  };
}

function record(teamId: string): ReportRecord {
  return {
    revision: 1,
    report: {
      id: 'report-1',
      teamId,
      missionId: 'mission-1',
      title: 'Report',
      status: 'draft',
      sections: [],
      snapshots: [],
      reviewSessions: [],
      evidence: [],
      publications: [],
    },
  };
}

async function expectSafeException(
  promise: Promise<unknown>,
  status: number,
  code: string,
  retryable = false,
): Promise<void> {
  try {
    await promise;
    throw new Error('Expected safe HTTP exception');
  } catch (error) {
    expect(error).toBeInstanceOf(HttpException);
    const exception = error as HttpException;
    expect(exception.getStatus()).toBe(status);
    const body = exception.getResponse() as Record<string, unknown>;
    expect(body).toMatchObject({ code, retryable });
    expect(body['correlationId']).toMatch(/^reporting_/);
    expect(Object.keys(body).sort()).toEqual(['code', 'correlationId', 'retryable']);
  }
}
