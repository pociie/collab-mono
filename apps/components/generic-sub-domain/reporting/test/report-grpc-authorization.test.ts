import { Metadata, status } from '@grpc/grpc-js';
import { describe, expect, it, vi } from 'vitest';
import type { ReportCommandPort, ReportReaderPort, ReportRecord } from '../index.js';
import {
  createReportGrpcAdapter,
  ReportGrpcAuthorityResolver,
  REPORT_SERVICE_AUDIENCE_METADATA,
} from '../adapters/inbound/grpc/report-grpc-adapter.js';
import { createReportGrpcCallMetadata } from '../client/report-grpc-client.js';

const TOKEN = 'reporting-service-token-that-is-long-enough-123456';
const SESSION = 'normal-session-that-is-long-enough-1234567890';

describe('Report gRPC authorization', () => {
  it('denies all 12 RPCs before method logic when service/OBO metadata is absent', async () => {
    const commands = commandSpies();
    const reader = { read: vi.fn() } satisfies ReportReaderPort;
    const handler = createHandler(commands, reader, 'member');
    const calls = [
      () => handler.initialize({ reportId: 'r', teamId: 't', missionId: 'm', title: 'x' }, new Metadata()),
      () => handler.captureOutline({ reportId: 'r', sections: [] }, new Metadata()),
      () => handler.captureWorkflowSnapshot({ reportId: 'r', snapshotJson: Buffer.from('{}') }, new Metadata()),
      () => handler.submitWorkspaceResult({ reportId: 'r' }, new Metadata()),
      () => handler.openReviewSession({ reportId: 'r', sessionId: 's' }, new Metadata()),
      () => handler.recordFeedback({ reportId: 'r', sessionId: 's', feedbackId: 'f', sectionId: 'x', body: 'b' }, new Metadata()),
      () => handler.resolveFeedback({ reportId: 'r', sessionId: 's', feedbackId: 'f' }, new Metadata()),
      () => handler.acceptDecision({ reportId: 'r', sessionId: 's', decisionId: 'd', sectionId: 'x', goalId: 'g', selectedOptionIds: ['o'] }, new Metadata()),
      () => handler.attachEvidence({ reportId: 'r', evidence: { id: 'e', kind: 'text', label: 'E' } }, new Metadata()),
      () => handler.preparePublication({ reportId: 'r', publicationId: 'p', target: 'notion', evidenceIds: [] }, new Metadata()),
      () => handler.completePublication({ reportId: 'r', publicationId: 'p' }, new Metadata()),
      () => handler.readReport({ reportId: 'r' }, new Metadata()),
    ];
    for (const call of calls) {
      await expect(call()).rejects.toMatchObject({
        code: status.UNAUTHENTICATED,
        details: 'auth.unauthenticated',
      });
    }
    expect(reader.read).not.toHaveBeenCalled();
    expect(Object.values(commands).every(spy => spy.mock.calls.length === 0)).toBe(true);
  });

  it('rejects duplicate metadata, wrong audience, and insufficient capability', async () => {
    const sessions = { read: vi.fn().mockResolvedValue(subject('member')) };
    const readOnly = new ReportGrpcAuthorityResolver(sessions, [{
      serviceId: 'caller', token: TOKEN, capabilities: ['report:read'],
    }]);
    const duplicate = metadata();
    duplicate.add(REPORT_SERVICE_AUDIENCE_METADATA, 'reporting');
    await expect(readOnly.resolve(duplicate, 'report:read')).rejects.toMatchObject({
      code: status.UNAUTHENTICATED,
    });
    const wrongAudience = metadata();
    wrongAudience.set(REPORT_SERVICE_AUDIENCE_METADATA, 'reporting-extra');
    await expect(readOnly.resolve(wrongAudience, 'report:read')).rejects.toMatchObject({
      code: status.UNAUTHENTICATED,
    });
    await expect(readOnly.resolve(metadata(), 'report:write')).rejects.toMatchObject({
      code: status.PERMISSION_DENIED,
      details: 'auth.forbidden',
    });
  });

  it('canonicalizes initialize actor and feedback author from the verified OBO principal', async () => {
    const commands = commandSpies(record('team-1'));
    const reader = { read: vi.fn().mockResolvedValue(record('team-1')) } satisfies ReportReaderPort;
    const handler = createHandler(commands, reader, 'member');
    await handler.initialize({ reportId: 'r', teamId: 'team-1', missionId: 'm', title: 'T' }, metadata());
    await handler.recordFeedback({
      reportId: 'r', sessionId: 's', feedbackId: 'f', sectionId: 'section-1',
      authorId: 'attacker', body: 'Feedback',
    } as never, metadata());
    expect(commands.initialize).toHaveBeenCalledWith(expect.objectContaining({
      teamId: 'team-1',
      actor: { id: 'principal-1', kind: 'user' },
    }));
    expect(commands.recordFeedback).toHaveBeenCalledWith(expect.objectContaining({
      authorId: 'principal-1',
      actor: { id: 'principal-1', kind: 'user' },
    }));
  });

  it('uses the restored report team and converges missing/cross-team reports on not-found', async () => {
    const commands = commandSpies(record('team-2'));
    const cross = createHandler(commands, { read: vi.fn().mockResolvedValue(record('team-2')) }, 'member');
    const missing = createHandler(commands, { read: vi.fn().mockResolvedValue(undefined) }, 'member');
    await expect(cross.readReport({ reportId: 'r' }, metadata())).rejects.toMatchObject({
      code: status.NOT_FOUND,
      details: 'resource.not-found',
    });
    await expect(missing.readReport({ reportId: 'r' }, metadata())).rejects.toMatchObject({
      code: status.NOT_FOUND,
      details: 'resource.not-found',
    });
  });

  it('allows observer reads and denies observer writes', async () => {
    const commands = commandSpies(record('team-1'));
    const reader = { read: vi.fn().mockResolvedValue(record('team-1')) };
    const handler = createHandler(commands, reader, 'observer');
    await expect(handler.readReport({ reportId: 'r' }, metadata())).resolves.toBeDefined();
    await expect(handler.submitWorkspaceResult({ reportId: 'r' }, metadata())).rejects.toMatchObject({
      code: status.PERMISSION_DENIED,
      details: 'auth.forbidden',
    });
  });

  it('attaches exact service metadata with a distinct per-call OBO session', () => {
    const first = createReportGrpcCallMetadata(
      { serviceId: 'caller', token: TOKEN },
      { onBehalfOfSession: SESSION },
    );
    const secondSession = `${SESSION}-second`;
    const second = createReportGrpcCallMetadata(
      { serviceId: 'caller', token: TOKEN },
      { onBehalfOfSession: secondSession },
    );
    expect(first.getMap()).toEqual({
      'x-collab-service-id': 'caller',
      'x-collab-service-audience': 'reporting',
      'x-collab-service-token': TOKEN,
      'x-collab-on-behalf-of-session': SESSION,
    });
    expect(second.get('x-collab-on-behalf-of-session')).toEqual([secondSession]);
    expect(first.get('x-collab-on-behalf-of-session')).toEqual([SESSION]);
  });
});

function createHandler(
  commands: ReturnType<typeof commandSpies>,
  reader: ReportReaderPort,
  role: 'owner' | 'member' | 'observer',
) {
  const authority = new ReportGrpcAuthorityResolver(
    { read: vi.fn().mockResolvedValue(subject(role)) },
    [{ serviceId: 'caller', token: TOKEN, capabilities: ['report:read', 'report:write'] }],
  );
  return createReportGrpcAdapter({ commands: commands as unknown as ReportCommandPort, reader, authority });
}

function metadata(): Metadata {
  return createReportGrpcCallMetadata(
    { serviceId: 'caller', token: TOKEN },
    { onBehalfOfSession: SESSION },
  );
}

function subject(role: 'owner' | 'member' | 'observer') {
  return { principalId: 'principal-1', memberships: [{ teamId: 'team-1', role }] };
}

function commandSpies(result: ReportRecord = record('team-1')) {
  return {
    initialize: vi.fn().mockResolvedValue(result),
    captureOutline: vi.fn().mockResolvedValue(result),
    captureWorkflowSnapshot: vi.fn().mockResolvedValue(result),
    submitWorkspaceResult: vi.fn().mockResolvedValue(result),
    openReviewSession: vi.fn().mockResolvedValue(result),
    recordFeedback: vi.fn().mockResolvedValue(result),
    resolveFeedback: vi.fn().mockResolvedValue(result),
    acceptDecision: vi.fn().mockResolvedValue(result),
    attachEvidence: vi.fn().mockResolvedValue(result),
    preparePublication: vi.fn().mockResolvedValue(result),
    completePublication: vi.fn().mockResolvedValue(result),
    captureDocumentSnapshot: vi.fn().mockResolvedValue(result),
  };
}

function record(teamId: string): ReportRecord {
  return {
    revision: 1,
    report: {
      id: 'r', teamId, missionId: 'm', title: 'Report', status: 'draft', sections: [],
      snapshots: [], reviewSessions: [], evidence: [], publications: [],
    },
  };
}
