import { status } from '@grpc/grpc-js';
import { describe, expect, it, vi } from 'vitest';
import type { ReportGrpcClient } from '../client.js';
import type { ReportRecord } from '../index.js';
import {
  readRscNormalSession,
  ReportRscConfigurationError,
  resolveReportRscClientOptions,
} from '../adapters/inbound/rsc/report-rsc-security.js';
import { authorizeReportRscRequest } from '../adapters/inbound/rsc/report-rsc-route.js';

const SESSION = 'normal-session-that-is-long-enough-1234567890';
const TOKEN = 'reporting-rsc-service-token-that-is-long-enough-123456';

describe('Reporting RSC security', () => {
  it('requires a configured Reporting identity and endpoint at construction', () => {
    expect(() => resolveReportRscClientOptions({})).toThrow(ReportRscConfigurationError);
    expect(() => resolveReportRscClientOptions({
      REPORT_GRPC_URL: 'http://localhost:5001',
      COLLAB_REPORTING_RSC_SERVICE_ID: 'report-rsc',
      COLLAB_REPORTING_RSC_SERVICE_TOKEN: TOKEN,
    })).toThrow(ReportRscConfigurationError);
    expect(resolveReportRscClientOptions({
      REPORT_GRPC_URL: 'localhost:5001',
      COLLAB_REPORTING_RSC_SERVICE_ID: 'report-rsc',
      COLLAB_REPORTING_RSC_SERVICE_TOKEN: TOKEN,
    })).toEqual({
      url: 'localhost:5001',
      identity: { serviceId: 'report-rsc', token: TOKEN },
    });
  });

  it('reads only one bounded collab_session cookie', () => {
    expect(readRscNormalSession(new Request('http://local/report.rsc', {
      headers: { cookie: `actor=attacker; collab_session=${SESSION}; role=owner` },
    }))).toBe(SESSION);
    expect(readRscNormalSession(new Request('http://local/report.rsc', {
      headers: { cookie: `collab_session=${SESSION}; collab_session=${SESSION}` },
    }))).toBeUndefined();
    expect(readRscNormalSession(new Request('http://local/report.rsc', {
      headers: { cookie: 'collab_session=%E0%A4%A' },
    }))).toBeUndefined();
    expect(readRscNormalSession(new Request('http://local/report.rsc', {
      headers: { 'x-collab-on-behalf-of-session': SESSION },
    }))).toBeUndefined();
  });

  it('returns a safe 401 without invoking gRPC when the cookie is absent', async () => {
    const client = fakeClient();
    const response = await authorizeReportRscRequest(new Request(
      'http://local/report.rsc?teamId=team-1&reportId=report-1',
    ), client);
    expect(response).toBeInstanceOf(Response);
    if (!(response instanceof Response)) throw new Error('Expected safe response');
    expect(response.status).toBe(401);
    await expectSafeBody(response, 'auth.unauthenticated', false);
    expect(client.readReport).not.toHaveBeenCalled();
  });

  it('passes OBO request-locally and conceals a restored-team mismatch', async () => {
    const client = fakeClient(record('team-2'));
    const response = await authorizeReportRscRequest(request('team-1', 'report-1'), client);
    expect(response).toBeInstanceOf(Response);
    if (!(response instanceof Response)) throw new Error('Expected safe response');
    expect(client.readReport).toHaveBeenCalledWith('report-1', {
      onBehalfOfSession: SESSION,
    });
    expect(response.status).toBe(404);
    await expectSafeBody(response, 'resource.not-found', false);
  });

  it.each([
    [status.UNAUTHENTICATED, 401, 'auth.unauthenticated', false],
    [status.PERMISSION_DENIED, 403, 'auth.forbidden', false],
    [status.NOT_FOUND, 404, 'resource.not-found', false],
    [status.UNAVAILABLE, 503, 'service.unavailable', true],
  ] as const)('maps upstream status %s without reflecting raw details', async (
    grpcStatus,
    httpStatus,
    code,
    retryable,
  ) => {
    const client = fakeClient();
    vi.mocked(client.readReport).mockRejectedValue({
      code: grpcStatus,
      message: 'raw upstream token=/secret/path',
    });
    const response = await authorizeReportRscRequest(request('team-1', 'report-1'), client);
    expect(response).toBeInstanceOf(Response);
    if (!(response instanceof Response)) throw new Error('Expected safe response');
    expect(response.status).toBe(httpStatus);
    const text = await response.text();
    expect(text).not.toContain('raw upstream');
    expect(text).not.toContain('/secret/path');
    const body = JSON.parse(text) as Record<string, unknown>;
    expect(body).toMatchObject({ code, retryable });
    expect(body['correlationId']).toMatch(/^reporting_/);
    expect(Object.keys(body).sort()).toEqual(['code', 'correlationId', 'retryable']);
  });
});

function request(teamId: string, reportId: string): Request {
  return new Request(`http://local/report.rsc?teamId=${teamId}&reportId=${reportId}`, {
    headers: { cookie: `collab_session=${SESSION}` },
  });
}

function fakeClient(value?: ReportRecord): ReportGrpcClient {
  return {
    initialize: vi.fn(),
    captureOutline: vi.fn(),
    readReport: vi.fn().mockResolvedValue(value),
  };
}

function record(teamId: string): ReportRecord {
  return {
    revision: 1,
    report: {
      id: 'report-1', teamId, missionId: 'mission-1', title: 'Report', status: 'draft',
      sections: [], snapshots: [], reviewSessions: [], evidence: [], publications: [],
    },
  };
}

async function expectSafeBody(
  response: Response,
  code: string,
  retryable: boolean,
): Promise<void> {
  const body = await response.json() as Record<string, unknown>;
  expect(body).toMatchObject({ code, retryable });
  expect(body['correlationId']).toMatch(/^reporting_/);
  expect(Object.keys(body).sort()).toEqual(['code', 'correlationId', 'retryable']);
}
