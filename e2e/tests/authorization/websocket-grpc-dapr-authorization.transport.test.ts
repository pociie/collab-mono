import { Metadata, status } from '@grpc/grpc-js';
import { WsException } from '@nestjs/websockets';
import { describe, expect, it, vi } from 'vitest';
import { protectedServiceHeaders } from '../../../apps/components/generic-sub-domain/chat-gateway/adapters/outbound/security/protected-service-request.js';
import { runWithSocketRequestAuthority } from '../../../apps/components/generic-sub-domain/chat-gateway/adapters/security/socket-request-authority-context.js';
import {
  createReportGrpcAdapter,
  ReportGrpcAuthorityResolver,
  ReportGrpcSafeError,
} from '../../../apps/components/generic-sub-domain/reporting/adapters/inbound/grpc/report-grpc-adapter.js';
import {
  REPORT_OBO_SESSION_METADATA,
  REPORT_SERVICE_AUDIENCE_METADATA,
  REPORT_SERVICE_ID_METADATA,
  REPORT_SERVICE_TOKEN_METADATA,
} from '../../../apps/components/generic-sub-domain/reporting/adapters/inbound/grpc/security/report-grpc-authority.js';
import { createDaprReportTraceReader } from '../../../apps/components/generic-sub-domain/provenance/adapters/outbound/dapr/create-dapr-report-trace-reader.js';

const sourceModule = (specifier: string): Promise<Record<string, any>> => import(specifier);
const chatGatewayModule = await sourceModule(
  new URL(
    '../../../apps/components/generic-sub-domain/chat-gateway/adapters/inbound/websocket/chat.gateway.ts',
    import.meta.url,
  ).href,
);
const { ChatGateway } = chatGatewayModule;

const TRUSTED_ORIGIN = 'https://collab.example';
const SESSION_A = 'a'.repeat(48);
const SESSION_B = 'b'.repeat(48);
const SESSION_OUTSIDE = 'o'.repeat(48);
const SERVICE_TOKEN = 's'.repeat(48);

describe('Phase 7 direct WebSocket, gRPC, Dapr, and Provenance authorization matrix', () => {
  it('[P0] admits Chat only after exact-Origin cookie authority and replaces all allowed actors', async () => {
    const fixture = chatFixture();
    const client = chatSocket('socket-a', SESSION_A);

    expect(await passHandshake(fixture.gateway, client)).toBeUndefined();
    fixture.gateway.handleConnection(client as never);
    await fixture.gateway.handleOpenSession(client as never, {
      id: 'channel-1',
      mode: 'sequential',
      participantIds: ['attacker', 'victim'],
    });
    await fixture.gateway.handlePublishMessage(client as never, {
      messageId: 'message-1',
      channelId: 'channel-1',
      content: 'hello',
      authorId: 'attacker',
    });
    await fixture.gateway.handleReceiveInstruction(client as never, {
      channelId: 'channel-1',
      content: 'plan',
      authorId: 'attacker',
      ids: { exchangeId: 'exchange-1', executionId: 'execution-1' },
    });
    await fixture.gateway.handleConfirmPlan(client as never, {
      executionId: 'execution-1',
      confirmingUserId: 'attacker',
    });
    await fixture.gateway.handleHaltExecution(client as never, {
      executionId: 'execution-1',
      requestedBy: 'attacker',
    });

    expect(fixture.ports.registry.register).toHaveBeenCalledWith(client);
    expect(fixture.ports.openSession.conduct).toHaveBeenCalledWith(
      expect.objectContaining({ participantIds: ['principal-a'] }),
    );
    expect(fixture.ports.publishMessage.conduct).toHaveBeenCalledWith(
      expect.objectContaining({ authorId: 'principal-a' }),
    );
    expect(fixture.ports.receiveInstruction.conduct).toHaveBeenCalledWith(
      expect.objectContaining({ authorId: 'principal-a' }),
    );
    expect(fixture.ports.confirmPlan.conduct).toHaveBeenCalledWith(
      expect.objectContaining({ confirmingUserId: 'principal-a' }),
    );
    expect(fixture.ports.haltExecution.conduct).toHaveBeenCalledWith(
      expect.objectContaining({ requestedBy: 'principal-a' }),
    );

    const lookalike = chatSocket('socket-lookalike', SESSION_A, `${TRUSTED_ORIGIN}.evil`);
    const failure = await passHandshake(fixture.gateway, lookalike);
    expect(failure).toMatchObject({
      message: 'auth.forbidden',
      data: { code: 'auth.forbidden', message: 'auth.forbidden' },
    });
  });

  it('[P0] revalidates Chat sessions per event, isolates sockets, and disconnects only the revoked subject', async () => {
    let revokedA = false;
    const fixture = chatFixture({
      resolve: async token => {
        if (token === SESSION_A && !revokedA) return authenticated('principal-a', 'member');
        if (token === SESSION_B) return authenticated('principal-b', 'member');
        return { outcome: 'unauthenticated' as const };
      },
    });
    const clientA = chatSocket('socket-a', SESSION_A);
    const clientB = chatSocket('socket-b', SESSION_B);
    expect(await passHandshake(fixture.gateway, clientA)).toBeUndefined();
    expect(await passHandshake(fixture.gateway, clientB)).toBeUndefined();

    revokedA = true;
    expect(
      await socketFailure(
        fixture.gateway.handleOpenSession(clientA as never, {
          id: 'channel-a',
          mode: 'sequential',
          participantIds: [],
        }),
      ),
    ).toEqual({ code: 'auth.unauthenticated', message: 'auth.unauthenticated' });
    expect(clientA.disconnect).toHaveBeenCalledWith(true);

    await expect(
      fixture.gateway.handleOpenSession(clientB as never, {
        id: 'channel-b',
        mode: 'sequential',
        participantIds: ['attacker'],
      }),
    ).resolves.toMatchObject({ id: 'channel-b', participantIds: ['principal-b'] });
    expect(clientB.disconnect).not.toHaveBeenCalled();
  });

  it('[P0] denies observer Chat mutation, cross-Team access, global state, and Dapr adjustment before invocation', async () => {
    const fixture = chatFixture({
      resolve: async () => authenticated('observer-a', 'observer'),
    });
    const client = chatSocket('socket-observer', SESSION_A);
    expect(await passHandshake(fixture.gateway, client)).toBeUndefined();

    expect(
      await socketFailure(
        fixture.gateway.handleSendChatPrompt(client as never, {
          teamId: 'team-1',
          userId: 'attacker',
          content: 'mutate',
          history: [],
        }),
      ),
    ).toEqual({ code: 'auth.forbidden', message: 'auth.forbidden' });
    expect(
      await socketFailure(
        fixture.gateway.handleSendChatPrompt(client as never, {
          teamId: 'other-team',
          userId: 'attacker',
          content: 'enumerate',
          history: [],
        }),
      ),
    ).toEqual({ code: 'resource.not-found', message: 'resource.not-found' });

    for (const denied of [
      fixture.gateway.handleSubmitAdjustment(client as never),
      fixture.gateway.handleRequestRunStatus(client as never),
      fixture.gateway.handleInspectRuntime(client as never),
      fixture.gateway.handleResolveApproval(client as never),
      fixture.gateway.handleCancelRun(client as never),
    ]) {
      expect(await socketFailure(denied)).toEqual({
        code: 'resource.not-found',
        message: 'resource.not-found',
      });
    }
    expect(fixture.ports.promptSubmission.send).not.toHaveBeenCalled();
  });

  it('[P0] redacts unexpected Chat adapter failures to the exact stable socket error', async () => {
    const fixture = chatFixture();
    const client = chatSocket('socket-a', SESSION_A);
    expect(await passHandshake(fixture.gateway, client)).toBeUndefined();
    fixture.ports.promptSubmission.send.mockRejectedValueOnce(
      new Error(`provider token=${'t'.repeat(48)} /private/workspace stack`),
    );

    const failure = await socketFailure(
      fixture.gateway.handleSendChatPrompt(client as never, {
        teamId: 'team-1',
        userId: 'attacker',
        content: 'prompt',
        history: [],
      }),
    );
    expect(failure).toEqual({ code: 'internal.unavailable', message: 'internal.unavailable' });
    expect(JSON.stringify(failure)).not.toContain('/private/workspace');
    expect(JSON.stringify(failure)).not.toContain('t'.repeat(48));
  });

  it('[P0] keeps concurrent Admin and Board OBO metadata isolated by async request context', async () => {
    const observed: Array<Record<string, string>> = [];
    let releaseA: (() => void) | undefined;
    const gateA = new Promise<void>(resolve => {
      releaseA = resolve;
    });

    const run = (session: string, principalId: string, audience: 'admin' | 'board') =>
      runWithSocketRequestAuthority(
        {
          opaqueSession: session,
          principalId,
          memberships: [{ teamId: 'team-1', role: 'member', projectIds: ['project-1'] }],
          expiresAt: '2099-01-01T00:00:00.000Z',
        },
        async () => {
          if (session === SESSION_A) await gateA;
          observed.push(
            protectedServiceHeaders({
              authority: {
                serviceId: `chat-${audience}`,
                audience,
                token: audience === 'admin' ? 'x'.repeat(48) : 'y'.repeat(48),
              },
              audience,
              teamId: 'team-1',
              principalId,
            }) as Record<string, string>,
          );
        },
      );

    const pendingA = run(SESSION_A, 'principal-a', 'admin');
    await run(SESSION_B, 'principal-b', 'board');
    releaseA?.();
    await pendingA;

    expect(observed).toContainEqual(
      expect.objectContaining({
        'x-collab-service-audience': 'admin',
        'x-collab-on-behalf-of-session': SESSION_A,
      }),
    );
    expect(observed).toContainEqual(
      expect.objectContaining({
        'x-collab-service-audience': 'board',
        'x-collab-on-behalf-of-session': SESSION_B,
      }),
    );
  });

  it('[P0] requires exact Reporting service metadata and current OBO before reader or command logic', async () => {
    const fixture = grpcFixture();

    await expectGrpcFailure(
      fixture.adapter.readReport({ reportId: 'report-1' }, new Metadata()),
      status.UNAUTHENTICATED,
      'auth.unauthenticated',
    );
    expect(fixture.reader.read).not.toHaveBeenCalled();

    const wrongAudience = reportMetadata(SESSION_A);
    wrongAudience.set(REPORT_SERVICE_AUDIENCE_METADATA, 'board');
    await expectGrpcFailure(
      fixture.adapter.readReport({ reportId: 'report-1' }, wrongAudience),
      status.UNAUTHENTICATED,
      'auth.unauthenticated',
    );
    expect(fixture.reader.read).not.toHaveBeenCalled();

    const readOnly = grpcFixture(['report:read']);
    await expectGrpcFailure(
      readOnly.adapter.initialize(
        {
          reportId: 'report-new',
          teamId: 'team-1',
          missionId: 'mission-1',
          title: 'Report',
        },
        reportMetadata(SESSION_A),
      ),
      status.PERMISSION_DENIED,
      'auth.forbidden',
    );
    expect(readOnly.commands.initialize).not.toHaveBeenCalled();

    await expectGrpcFailure(
      fixture.adapter.readReport({ reportId: 'report-1' }, reportMetadata(SESSION_OUTSIDE)),
      status.NOT_FOUND,
      'resource.not-found',
    );
  });

  it('[P0] replaces Reporting gRPC actor/author and denies observer writes', async () => {
    const fixture = grpcFixture();
    await fixture.adapter.initialize(
      {
        reportId: 'report-new',
        teamId: 'team-1',
        missionId: 'mission-1',
        title: 'Report',
        actor: { id: 'attacker' },
      } as never,
      reportMetadata(SESSION_A),
    );
    await fixture.adapter.recordFeedback(
      {
        reportId: 'report-1',
        sessionId: 'review-1',
        feedbackId: 'feedback-1',
        sectionId: 'section-1',
        body: 'Feedback',
        actor: { id: 'attacker' },
        authorId: 'attacker',
      } as never,
      reportMetadata(SESSION_A),
    );

    expect(fixture.commands.initialize).toHaveBeenCalledWith(
      expect.objectContaining({ actor: { id: 'principal-a', kind: 'user' } }),
    );
    expect(fixture.commands.recordFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        actor: { id: 'principal-a', kind: 'user' },
        authorId: 'principal-a',
      }),
    );
    expect(JSON.stringify(fixture.commands.initialize.mock.calls)).not.toContain('attacker');
    expect(JSON.stringify(fixture.commands.recordFeedback.mock.calls)).not.toContain('attacker');

    await expectGrpcFailure(
      fixture.adapter.initialize(
        {
          reportId: 'observer-report',
          teamId: 'team-1',
          missionId: 'mission-1',
          title: 'Observer report',
        },
        reportMetadata(SESSION_B),
      ),
      status.PERMISSION_DENIED,
      'auth.forbidden',
    );
  });

  it('[P0] returns identical Reporting gRPC errors for missing and out-of-scope reports', async () => {
    const fixture = grpcFixture();
    const missing = await captureGrpcFailure(
      fixture.adapter.readReport({ reportId: 'missing' }, reportMetadata(SESSION_A)),
    );
    const outside = await captureGrpcFailure(
      fixture.adapter.readReport({ reportId: 'outside' }, reportMetadata(SESSION_A)),
    );
    expect(missing).toEqual(outside);
    expect(missing).toEqual({ code: status.NOT_FOUND, details: 'resource.not-found' });
  });

  it('[P0] keeps the uncredentialed Provenance Dapr reader denied by Reporting before lookup', async () => {
    const fixture = grpcFixture();
    const provenance = createDaprReportTraceReader({
      invoker: {
        invoke: vi.fn(async (_appId, methodName, method, data) => {
          expect(methodName).toBe('readReport');
          expect(method).toBe('POST');
          return fixture.adapter.readReport(data as { reportId: string }, new Metadata());
        }),
      },
    });

    await expectGrpcFailure(
      provenance.read('report-1'),
      status.UNAUTHENTICATED,
      'auth.unauthenticated',
    );
    expect(fixture.reader.read).not.toHaveBeenCalled();
  });
});

function chatFixture(
  options: {
    readonly resolve?: (
      token: string,
    ) => Promise<ReturnType<typeof authenticated> | { outcome: 'unauthenticated' }>;
  } = {},
) {
  const openSession = { conduct: vi.fn(input => ({ ...input })) };
  const publishMessage = { conduct: vi.fn(input => ({ ...input })) };
  const receiveInstruction = {
    conduct: vi.fn(() => ({
      outcome: 'accepted',
      channelId: 'channel-1',
      exchangeId: 'exchange-1',
      executionId: 'execution-1',
    })),
  };
  const haltExecution = { conduct: vi.fn(input => ({ ...input })) };
  const confirmPlan = { conduct: vi.fn(input => ({ ...input })) };
  const closeDiscussion = { conduct: vi.fn(input => ({ ...input })) };
  const registry = { register: vi.fn(), unregister: vi.fn() };
  const promptSubmission = { send: vi.fn(async () => undefined) };
  const workflowModification = { proposeForClient: vi.fn(async () => undefined) };
  const sessionAuthority = {
    resolve: vi.fn(
      options.resolve ??
        (async token =>
          token === SESSION_B
            ? authenticated('principal-b', 'member')
            : authenticated('principal-a', 'member')),
    ),
  };
  const gateway = new ChatGateway(
    openSession as never,
    publishMessage as never,
    receiveInstruction as never,
    haltExecution as never,
    confirmPlan as never,
    closeDiscussion as never,
    registry as never,
    promptSubmission as never,
    workflowModification as never,
    sessionAuthority,
    {
      trustedOrigins: [TRUSTED_ORIGIN],
      adminServiceUrl: 'https://admin.internal',
      boardServiceUrl: 'https://board.internal',
      serviceAuthorities: {
        admin: { serviceId: 'chat-admin', audience: 'admin', token: 'x'.repeat(48) },
        board: { serviceId: 'chat-board', audience: 'board', token: 'y'.repeat(48) },
      },
    },
  );
  return {
    gateway,
    ports: {
      openSession,
      publishMessage,
      receiveInstruction,
      haltExecution,
      confirmPlan,
      closeDiscussion,
      registry,
      promptSubmission,
      workflowModification,
      sessionAuthority,
    },
  };
}

function authenticated(principalId: string, role: 'owner' | 'member' | 'observer') {
  return {
    outcome: 'authenticated' as const,
    subject: {
      principalId,
      memberships: [{ teamId: 'team-1', role, projectIds: ['project-1'] }],
      expiresAt: '2099-01-01T00:00:00.000Z',
    },
  };
}

function chatSocket(id: string, session: string, origin = TRUSTED_ORIGIN) {
  return {
    id,
    handshake: {
      headers: { origin, cookie: `collab_session=${session}` },
      auth: { collab_session: 'attacker', userId: 'attacker' },
      query: { collab_session: 'attacker', teamId: 'other-team' },
    },
    disconnect: vi.fn(),
    emit: vi.fn(),
  };
}

async function passHandshake(gateway: any, client: ReturnType<typeof chatSocket>) {
  let middleware: ((client: never, next: (error?: Error) => void) => void) | undefined;
  gateway.afterInit({
    use: vi.fn(handler => {
      middleware = handler;
    }),
  } as never);
  return new Promise<Error | undefined>(resolve => middleware?.(client as never, resolve));
}

async function socketFailure(task: Promise<unknown>) {
  try {
    await task;
  } catch (error) {
    expect(error).toBeInstanceOf(WsException);
    const body = (error as WsException).getError() as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual(['code', 'message']);
    return body;
  }
  throw new Error('Expected socket failure');
}

function grpcFixture(
  capabilities: readonly ('report:read' | 'report:write')[] = ['report:read', 'report:write'],
) {
  const records = {
    'report-1': { report: { id: 'report-1', teamId: 'team-1' }, revision: 1 },
    outside: { report: { id: 'outside', teamId: 'team-2' }, revision: 1 },
  } as const;
  const reader = {
    read: vi.fn(async reportId => records[reportId as keyof typeof records]),
  };
  const commands = {
    initialize: vi.fn(async input => ({ report: { id: input.reportId, teamId: input.teamId } })),
    captureOutline: vi.fn(),
    captureWorkflowSnapshot: vi.fn(),
    submitWorkspaceResult: vi.fn(),
    openReviewSession: vi.fn(),
    recordFeedback: vi.fn(async input => ({ report: { id: input.reportId, teamId: 'team-1' } })),
    resolveFeedback: vi.fn(),
    acceptDecision: vi.fn(),
    attachEvidence: vi.fn(),
    preparePublication: vi.fn(),
    completePublication: vi.fn(),
  };
  const sessions = {
    read: vi.fn(async session => {
      if (session === SESSION_A) {
        return { principalId: 'principal-a', memberships: [{ teamId: 'team-1', role: 'member' }] };
      }
      if (session === SESSION_B) {
        return {
          principalId: 'principal-b',
          memberships: [{ teamId: 'team-1', role: 'observer' }],
        };
      }
      if (session === SESSION_OUTSIDE) {
        return {
          principalId: 'principal-outside',
          memberships: [{ teamId: 'team-2', role: 'member' }],
        };
      }
      return undefined;
    }),
  };
  const authority = new ReportGrpcAuthorityResolver(sessions as never, [
    {
      serviceId: 'e2e-report-client',
      token: SERVICE_TOKEN,
      capabilities,
    },
  ]);
  return {
    reader,
    commands,
    adapter: createReportGrpcAdapter({
      commands: commands as never,
      reader: reader as never,
      authority,
    }),
  };
}

function reportMetadata(session: string): Metadata {
  const metadata = new Metadata();
  metadata.set(REPORT_SERVICE_ID_METADATA, 'e2e-report-client');
  metadata.set(REPORT_SERVICE_AUDIENCE_METADATA, 'reporting');
  metadata.set(REPORT_SERVICE_TOKEN_METADATA, SERVICE_TOKEN);
  metadata.set(REPORT_OBO_SESSION_METADATA, session);
  return metadata;
}

async function captureGrpcFailure(task: Promise<unknown>) {
  try {
    await task;
  } catch (error) {
    expect(error).toBeInstanceOf(ReportGrpcSafeError);
    const failure = error as ReportGrpcSafeError;
    expect(Object.keys(failure).sort()).toEqual(['code', 'details', 'name']);
    return { code: failure.code, details: failure.details };
  }
  throw new Error('Expected gRPC failure');
}

async function expectGrpcFailure(task: Promise<unknown>, code: status, details: string) {
  await expect(captureGrpcFailure(task)).resolves.toEqual({ code, details });
}
