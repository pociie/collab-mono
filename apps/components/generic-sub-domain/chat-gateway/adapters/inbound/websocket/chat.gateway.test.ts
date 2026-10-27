import { WsException } from '@nestjs/websockets';
import { describe, expect, it, vi } from 'vitest';
import { requireSocketRequestAuthority } from '../../security/socket-request-authority-context.js';
import { ChatGateway } from './chat.gateway.js';

const SESSION = 's'.repeat(48);

const memberSubject = {
  principalId: 'principal-1',
  memberships: [{ teamId: 'team-1', role: 'member' as const, projectIds: ['project-1'] }],
  expiresAt: '2099-01-01T00:00:00.000Z',
};

function authenticated(subject = memberSubject) {
  return { outcome: 'authenticated' as const, subject };
}

function socket(overrides: Record<string, unknown> = {}) {
  return {
    id: 'socket-1',
    handshake: {
      headers: {
        origin: 'http://localhost:5173',
        cookie: `other=value; collab_session=${SESSION}`,
      },
      auth: { collab_session: 'attacker-auth-token', userId: 'attacker' },
      query: { collab_session: 'attacker-query-token', teamId: 'other-team' },
    },
    emit: vi.fn(),
    disconnect: vi.fn(),
    ...overrides,
  };
}

function gatewayWithPorts(resolutions = [authenticated(), authenticated()]) {
  const openSession = { conduct: vi.fn(input => ({ ...input })) };
  const publishMessage = { conduct: vi.fn(input => ({ ...input })) };
  const receiveInstruction = {
    conduct: vi.fn(() => ({
      outcome: 'accepted' as const,
      channelId: 'channel-1',
      exchangeId: 'exchange-1',
      executionId: 'execution-1',
    })),
  };
  const haltExecution = { conduct: vi.fn(input => ({ ...input })) };
  const confirmPlan = { conduct: vi.fn(input => ({ ...input })) };
  const closeDiscussion = { conduct: vi.fn(input => ({ ...input })) };
  const sockets = { register: vi.fn(), unregister: vi.fn() };
  const promptSubmission = {
    send: vi.fn(async () => {
      expect(requireSocketRequestAuthority().opaqueSession).toBe(SESSION);
    }),
  };
  const workflowModifications = { proposeForClient: vi.fn(async () => undefined) };
  const submitContextResponse = {
    conduct: vi.fn(async () => undefined),
  };
  const missionWorkflowPlanning = {
    conduct: vi.fn(async request => ({
      status: 'rejected' as const,
      requestId: request.requestId,
      missionId: request.missionId,
      qualification: {
        status: 'unqualified' as const,
        observedEvidence: [],
        missingEvidence: ['test'],
        findings: ['test'],
        aggregationOwnerAgentId: 'mission-orchestrator',
      },
    })),
  };
  const sessionAuthority = {
    resolve: vi.fn(),
  };
  for (const resolution of resolutions) {
    sessionAuthority.resolve.mockResolvedValueOnce(resolution);
  }
  sessionAuthority.resolve.mockResolvedValue(authenticated());

  const gateway = new ChatGateway(
    openSession as never,
    publishMessage as never,
    receiveInstruction as never,
    haltExecution as never,
    confirmPlan as never,
    closeDiscussion as never,
    sockets as never,
    promptSubmission as never,
    workflowModifications as never,
    sessionAuthority,
    {
      trustedOrigins: ['http://localhost:5173'],
      adminServiceUrl: 'http://localhost:3003',
      boardServiceUrl: 'http://localhost:3002',
      serviceAuthorities: {
        admin: { serviceId: 'chat-admin', audience: 'admin', token: 'a'.repeat(48) },
        board: { serviceId: 'chat-board', audience: 'board', token: 'b'.repeat(48) },
      },
    },
    submitContextResponse as never,
    missionWorkflowPlanning as never,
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
      sockets,
      promptSubmission,
      workflowModifications,
      submitContextResponse,
      missionWorkflowPlanning,
      sessionAuthority,
    },
  };
}

async function passHandshake(gateway: ChatGateway, client: ReturnType<typeof socket>) {
  let middleware: ((client: never, next: (error?: Error) => void) => void) | undefined;
  gateway.afterInit({
    use: vi.fn(handler => {
      middleware = handler;
    }),
  } as never);
  const failure = await new Promise<Error | undefined>(resolve => {
    middleware?.(client as never, resolve);
  });
  return failure;
}

async function connectedGateway(resolutions?: ReturnType<typeof authenticated>[]) {
  const fixture = gatewayWithPorts(resolutions);
  const client = socket();
  expect(await passHandshake(fixture.gateway, client)).toBeUndefined();
  fixture.gateway.handleConnection(client as never);
  return { ...fixture, client };
}

async function socketFailure(work: Promise<unknown>) {
  try {
    await work;
  } catch (error) {
    expect(error).toBeInstanceOf(WsException);
    return (error as WsException).getError() as { code: string; message: string };
  }
  throw new Error('expected socket failure');
}

describe('ChatGateway locked authorization boundary', () => {
  it('authenticates only the cookie after an exact-origin handshake and registers afterward', async () => {
    const { gateway, ports } = gatewayWithPorts();
    const client = socket();

    expect(ports.sockets.register).not.toHaveBeenCalled();
    expect(await passHandshake(gateway, client)).toBeUndefined();
    expect(ports.sessionAuthority.resolve).toHaveBeenCalledWith(SESSION);
    expect(ports.sessionAuthority.resolve).not.toHaveBeenCalledWith('attacker-auth-token');

    gateway.handleConnection(client as never);
    expect(ports.sockets.register).toHaveBeenCalledWith(client);
  });

  it.each([undefined, 'http://localhost:5173.attacker.test', 'http://localhost:51730', '*'])(
    'rejects a missing or non-exact origin: %s',
    async origin => {
      const { gateway, ports } = gatewayWithPorts();
      const client = socket({
        handshake: {
          headers: { origin, cookie: `collab_session=${SESSION}` },
          auth: {},
          query: {},
        },
      });

      const failure = await passHandshake(gateway, client);
      expect(failure?.message).toBe('auth.forbidden');
      expect(ports.sessionAuthority.resolve).not.toHaveBeenCalled();
      gateway.handleConnection(client as never);
      expect(ports.sockets.register).not.toHaveBeenCalled();
      expect(client.disconnect).toHaveBeenCalledWith(true);
    },
  );

  it('re-resolves each event and canonicalizes human actors and participants', async () => {
    const { gateway, ports, client } = await connectedGateway();

    await gateway.handleOpenSession(client as never, {
      id: 'channel-1',
      mode: 'sequential',
      participantIds: ['attacker', 'victim'],
    });
    await gateway.handlePublishMessage(client as never, {
      messageId: 'message-1',
      channelId: 'channel-1',
      content: 'hello',
      authorId: 'attacker',
    });
    await gateway.handleReceiveInstruction(client as never, {
      channelId: 'channel-1',
      content: 'plan',
      authorId: 'attacker',
      ids: { exchangeId: 'exchange-1', executionId: 'execution-1' },
    });
    await gateway.handleConfirmPlan(client as never, {
      executionId: 'execution-1',
      confirmingUserId: 'attacker',
    });
    await gateway.handleHaltExecution(client as never, {
      executionId: 'execution-1',
      requestedBy: 'attacker',
    });
    await gateway.handleCloseDiscussion(client as never, {
      channelId: 'channel-1',
      anchorTargetId: 'anchor-1',
    });

    expect(ports.sessionAuthority.resolve).toHaveBeenCalledTimes(7);
    expect(ports.openSession.conduct).toHaveBeenCalledWith(
      expect.objectContaining({
        participantIds: ['principal-1'],
      }),
    );
    expect(ports.receiveInstruction.conduct).toHaveBeenCalledWith(
      expect.objectContaining({
        authorId: 'principal-1',
      }),
    );
    expect(ports.publishMessage.conduct).toHaveBeenCalledWith(
      expect.objectContaining({
        authorId: 'principal-1',
      }),
    );
    expect(ports.confirmPlan.conduct).toHaveBeenCalledWith({
      executionId: 'execution-1',
      confirmingUserId: 'principal-1',
    });
    expect(ports.haltExecution.conduct).toHaveBeenCalledWith({
      executionId: 'execution-1',
      requestedBy: 'principal-1',
    });
  });

  it('binds prompt and workflow actors to a current writable team membership', async () => {
    const { gateway, ports, client } = await connectedGateway();

    await gateway.handleSendChatPrompt(client as never, {
      teamId: 'team-1',
      userId: 'attacker',
      content: 'write docs',
      history: [],
      contextRefs: [{ kind: 'mission_doc', id: 'doc-1', label: 'Mission' }],
      executionShape: {
        kind: 'bounded_task',
        primaryTaskBoundaryRef: 'request:draft-document',
        outputContractRef: 'output:document-draft',
      },
    });
    await gateway.handleParseWorkflowModification(client as never, {
      teamId: 'team-1',
      userId: 'attacker',
      text: 'change the plan',
      stepContext: [],
    });

    expect(ports.promptSubmission.send).toHaveBeenCalledWith(
      client,
      expect.objectContaining({
        teamId: 'team-1',
        userId: 'principal-1',
        executionShape: {
          kind: 'bounded_task',
          primaryTaskBoundaryRef: 'request:draft-document',
          outputContractRef: 'output:document-draft',
        },
      }),
    );
    expect(ports.workflowModifications.proposeForClient).toHaveBeenCalledWith(
      client,
      expect.objectContaining({ userId: 'principal-1' }),
    );
  });

  it('correlates a mission workflow planning request through the authenticated /chat path', async () => {
    const { gateway, ports, client } = await connectedGateway();

    const result = await gateway.handleRequestMissionWorkflowPlan(client as never, {
      requestId: 'request-1',
      teamId: 'team-1',
      missionId: 'mission-1',
      mission: {
        title: 'Mission',
        purpose: 'Purpose',
        deliverable: 'Deliverable',
        completionCriteria: 'Done',
        validation: 'Review',
        stopConditions: 'Stop on missing authority',
      },
      goals: [
        {
          goalId: 'goal-1',
          title: 'Goal',
          category: 'engineering',
          suggestedAgentKinds: ['back'],
          purpose: 'Goal purpose',
          deliverable: 'Goal deliverable',
          completionCriteria: 'Goal done',
          validation: 'Goal review',
          effectClaims: [{ resource: 'source:goal-1', mode: 'write' }],
        },
      ],
    });

    expect(result).toMatchObject({
      status: 'rejected',
      requestId: 'request-1',
      missionId: 'mission-1',
    });
    expect(ports.missionWorkflowPlanning.conduct).toHaveBeenCalledWith(
      expect.objectContaining({
        requestId: 'request-1',
        missionId: 'mission-1',
        userId: 'principal-1',
        mission: expect.objectContaining({ purpose: 'Purpose' }),
      }),
    );
  });

  it('converges unknown and cross-team targets on resource.not-found', async () => {
    const { gateway, ports, client } = await connectedGateway();

    const crossTeam = await socketFailure(
      gateway.handleSendChatPrompt(client as never, {
        teamId: 'team-other',
        userId: 'principal-1',
        content: 'secret',
        history: [],
      }),
    );
    const malformed = await socketFailure(
      gateway.handleSendChatPrompt(client as never, {
        teamId: '',
        userId: 'principal-1',
        content: 'secret',
        history: [],
      }),
    );

    expect(crossTeam.code).toBe('resource.not-found');
    expect(malformed.code).toBe('resource.not-found');
    expect(ports.promptSubmission.send).not.toHaveBeenCalled();
  });

  it('rejects an authenticated observer from team write events', async () => {
    const observer = authenticated({
      ...memberSubject,
      memberships: [{ teamId: 'team-1', role: 'observer', projectIds: ['project-1'] }],
    });
    const { gateway, ports, client } = await connectedGateway([observer, observer]);

    const failure = await socketFailure(
      gateway.handleSendChatPrompt(client as never, {
        teamId: 'team-1',
        userId: 'principal-1',
        content: 'mutate',
        history: [],
      }),
    );

    expect(failure.code).toBe('auth.forbidden');
    expect(ports.promptSubmission.send).not.toHaveBeenCalled();
  });

  it('fails closed for caller-selected filesystem and process-global context', async () => {
    const { gateway, ports, client } = await connectedGateway();

    expect(
      (
        await socketFailure(
          gateway.handleSendChatPrompt(client as never, {
            teamId: 'team-1',
            userId: 'principal-1',
            content: 'read elsewhere',
            history: [],
            workspacePath: '/other-tenant',
          }),
        )
      ).code,
    ).toBe('resource.not-found');
    expect(
      (
        await socketFailure(
          gateway.handleSendChatPrompt(client as never, {
            teamId: 'team-1',
            userId: 'principal-1',
            content: 'replay run',
            history: [],
            contextRefs: [{ kind: 'orchestrator_run', runId: 'run-1', label: 'run' }],
          }),
        )
      ).code,
    ).toBe('resource.not-found');
    expect(
      (
        await socketFailure(
          gateway.handleSendChatPrompt(client as never, {
            teamId: 'team-1',
            userId: 'principal-1',
            content: 'run mission',
            history: [],
            contextRefs: [
              {
                kind: 'mission_doc',
                id: 'mission-1',
                label: 'Mission',
                body: 'x'.repeat(256 * 1024 + 1),
              },
            ],
          }),
        )
      ).code,
    ).toBe('resource.not-found');
    const globalEvents = [
      () => gateway.handleRequestRunStatus(client as never),
      () => gateway.handleRoutingRecommendationDecision(client as never),
      () => gateway.handleInspectRuntime(client as never),
      () => gateway.handleSearchSession(client as never),
      () => gateway.handleResolveApproval(client as never),
      () => gateway.handleResolveNegotiation(client as never),
      () => gateway.handleResolveCoordination(client as never),
      () => gateway.handleSubmitCoordinationResponse(client as never),
      () => gateway.handleSubmitAdjustment(client as never),
      () => gateway.handleCancelRun(client as never),
    ];
    for (const event of globalEvents) {
      expect((await socketFailure(event())).code).toBe('resource.not-found');
    }
    expect(ports.promptSubmission.send).not.toHaveBeenCalled();
    expect(ports.sessionAuthority.resolve).toHaveBeenCalledTimes(14);
  });

  it.each([
    { kind: 'orchestration' },
    { kind: 'sourced_inspection', mutationIntent: 'requested' },
    { kind: 'direct_response', unexpected: true },
    {
      kind: 'bounded_task',
      primaryTaskBoundaryRef: 'unsafe ref with spaces',
      outputContractRef: 'output:draft',
    },
    {
      kind: 'bounded_task',
      primaryTaskBoundaryRef: 'request:draft',
    },
  ])('rejects an unknown or malformed browser execution shape: %j', async executionShape => {
    const { gateway, ports, client } = await connectedGateway();

    const failure = await socketFailure(
      gateway.handleSendChatPrompt(
        client as never,
        {
          teamId: 'team-1',
          userId: 'principal-1',
          content: 'draft a document',
          history: [],
          executionShape,
        } as never,
      ),
    );

    expect(failure.code).toBe('resource.not-found');
    expect(ports.promptSubmission.send).not.toHaveBeenCalled();
  });

  it('disconnects a socket whose session is revoked before its next event', async () => {
    const { gateway, ports, client } = await connectedGateway([
      authenticated(),
      { outcome: 'unauthenticated' },
    ] as never);

    const failure = await socketFailure(
      gateway.handleOpenSession(client as never, {
        id: 'channel-1',
        mode: 'sequential',
        participantIds: ['principal-1'],
      }),
    );

    expect(failure.code).toBe('auth.unauthenticated');
    expect(client.disconnect).toHaveBeenCalledWith(true);
    expect(ports.openSession.conduct).not.toHaveBeenCalled();
  });

  it('forwards only a bounded context response with the live socket identity', async () => {
    const { gateway, ports, client } = await connectedGateway();

    await gateway.handleSubmitContextResponse(client as never, {
      contextRequestId: 'context-1',
      requestRefId: 'request-1',
      disposition: 'provided',
      content: '최근 30일과 기상청 자료를 기준으로 합니다.',
    });

    expect(ports.submitContextResponse.conduct).toHaveBeenCalledWith({
      connectionId: 'socket-1',
      contextRequestId: 'context-1',
      requestRefId: 'request-1',
      disposition: 'provided',
      content: '최근 30일과 기상청 자료를 기준으로 합니다.',
    });
  });

  it('rejects empty provided context before attempting a workflow resume', async () => {
    const { gateway, ports, client } = await connectedGateway();

    const failure = await socketFailure(
      gateway.handleSubmitContextResponse(client as never, {
        contextRequestId: 'context-1',
        requestRefId: 'request-1',
        disposition: 'provided',
        content: '   ',
      }),
    );

    expect(failure.code).toBe('resource.not-found');
    expect(ports.submitContextResponse.conduct).not.toHaveBeenCalled();
  });

  it('normalizes adapter failures without exposing upstream tokens, paths, or stacks', async () => {
    const { gateway, ports, client } = await connectedGateway();
    ports.promptSubmission.send.mockRejectedValueOnce(
      new Error(`upstream ${'t'.repeat(48)} failed at /private/workspace`),
    );

    const failure = await socketFailure(
      gateway.handleSendChatPrompt(client as never, {
        teamId: 'team-1',
        userId: 'principal-1',
        content: 'hello',
        history: [],
      }),
    );

    expect(failure).toEqual({
      code: 'internal.unavailable',
      message: 'internal.unavailable',
    });
    expect(JSON.stringify(failure)).not.toContain('/private/workspace');
    expect(JSON.stringify(failure)).not.toContain('t'.repeat(48));
  });

  it('regenerates a safe-looking socket exception without its malicious message or extra fields', async () => {
    const { gateway, ports, client } = await connectedGateway();
    ports.promptSubmission.send.mockRejectedValueOnce(
      new WsException({
        code: 'auth.forbidden',
        message: 'provider token tok_secret at https://provider.invalid/private',
        requestId: 'req-secret',
      }),
    );

    const failure = await socketFailure(
      gateway.handleSendChatPrompt(client as never, {
        teamId: 'team-1',
        userId: 'principal-1',
        content: 'hello',
        history: [],
      }),
    );

    expect(failure).toEqual({ code: 'auth.forbidden', message: 'auth.forbidden' });
    expect(Object.keys(failure).sort()).toEqual(['code', 'message']);
    expect(JSON.stringify(failure)).not.toContain('tok_secret');
    expect(JSON.stringify(failure)).not.toContain('provider.invalid');
    expect(JSON.stringify(failure)).not.toContain('req-secret');
  });
});
