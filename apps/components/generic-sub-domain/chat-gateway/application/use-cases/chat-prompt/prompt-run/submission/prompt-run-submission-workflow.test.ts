import type { PromptRunRequestRef } from '../../../../../domain/prompt-run/index.js';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import type { OrchestratorRun } from '../../../../../domain/prompt-run/index.js';
import type { RuntimeRouteSession } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  SubmittedPromptRequest,
  SubmitPromptRequest,
} from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import {
  PromptRunSubmissionWorkflow,
  type PromptRunSubmissionWorkflowCollaborators,
} from './prompt-run-submission-workflow.js';
import { PromptRunRouteCollaborationAvailability } from '../../../../../domain/prompt-run/index.js';
import type { WorkspaceWriteAccessEvidence } from '../../../../ports/outbound/workspace/workspace-write-access-resolver.js';
import { PromptRunPreparedRouteExecution } from '../prepared/prompt-run-prepared-route-execution.js';
import { PromptRunRouteAnswering } from '../route/prompt-run-route-answering.js';
import { InMemoryPromptRunCancellationSessionRegistry } from '../../../../../adapters/outbound/memory/in-memory-prompt-run-cancellation-session-registry.js';
import { consumeUnifiedRuntimeTextStream } from '../../runtime-text/unified-runtime-text-stream.js';
import { RunCancellationWorkflowService } from '../../run/run-cancellation-workflow.service.js';
import type { AgentRuntimeDriverEvent } from '@collab/feature-agent-runtime/runtime-orchestration';
import type {
  PromptRunShadowModeReservedSubmissionCarrier,
  PromptRunShadowModeReservedSubmissionFacts,
} from '../context/prompt-run-shadow-mode-continuation-transfer-coordinator.js';
import { ContinuablePromptRequests } from '../context/context-evidence-continuation.js';

type Client = {
  readonly id: string;
  emit(event: string, payload: unknown): void;
};

function client(): Client {
  return {
    id: 'socket-1',
    emit() {},
  };
}

function request(): SubmitPromptRequest {
  return {
    teamId: 'team-1',
    userId: 'user-1',
    content: 'docs 문서를 작성해줘.',
    history: [],
    taskRef: {
      id: 'task-1',
      label: 'Task',
      status: 'running',
    },
  };
}

function requestRef(): PromptRunRequestRef {
  return {
    id: 'req-1',
    label: 'Request',
    excerpt: 'docs 문서를 작성해줘.',
  };
}

function submittedRequest(): SubmittedPromptRequest {
  return {
    ...request(),
    requestRef: requestRef(),
  };
}

function orchestratorRun(): OrchestratorRun {
  return {
    id: 'orch-1',
    requestRefId: 'req-1',
    userInstruction: 'docs 문서를 작성해줘.',
    status: 'running',
    contextRefs: [],
    subAgentRunIds: [],
    createdAt: 1000,
  };
}

function routeWorkflowExpectation() {
  return {
    routeId: 'route-1',
    requestRefId: 'req-1',
    routeKind: 'model_response',
    topology: 'direct',
    workflowRefs: [],
    routeLevelAgentRoles: [],
    requiredEvidenceKinds: ['route_contract'],
    outputContractKinds: ['route_workflow_expectation'],
    coordinationRequired: false,
    coordinationKinds: [],
    findings: [],
    source: 'gateway_route_handoff_projection',
  } as const;
}

function structuredRouteWorkflowExpectation() {
  return {
    routeId: 'structured-route',
    requestRefId: 'req-1',
    routeKind: 'workspace_edit_plan',
    topology: 'orchestrator_worker',
    workflowRefs: ['loop:opening'],
    routeLevelAgentRoles: ['workspace_editor'],
    requiredEvidenceKinds: ['route_contract', 'route_trace', 'policy:approval'],
    outputContractKinds: [
      'route_workflow_expectation',
      'agent_role_expectation',
      'approval_requirement',
    ],
    coordinationRequired: true,
    coordinationKinds: ['approval_required', 'multi_agent_topology'],
    findings: ['workflow context prepared'],
    source: 'gateway_route_handoff_projection',
  } as const;
}

function routedPrompt() {
  return {
    routeContext: () => ({
      routingRouteSnapshot: () => ({
        id: 'route-1',
        routeKind: 'model_response',
        topology: 'direct',
        classifier: 'deterministic',
        confidence: 0.9,
        evidenceRefs: [],
        policyRuleIds: [],
      }),
    }),
    routeExecutionExpectation: () => ({
      routeId: 'route-1',
      routeKind: 'model_response',
      topology: 'direct',
      selectedAgentIds: [],
      modelTier: 'default',
      missingContextKinds: [],
      approvalRequired: false,
      workspaceEdit: 'disabled',
      webSearch: 'allowed',
      localTools: 'guided',
      canExecuteWithoutHumanDecision: true,
    }),
  };
}

function structuredRoutedPrompt() {
  return {
    routeContext: () => ({
      routingRouteSnapshot: () => ({
        id: 'structured-route',
        routeKind: 'workspace_edit_plan',
        topology: 'orchestrator_worker',
        classifier: 'llm_structured',
        confidence: 0.91,
        evidenceRefs: ['ev-structured'],
        policyRuleIds: ['policy:approval'],
      }),
    }),
    routeExecutionExpectation: () => ({
      routeId: 'structured-route',
      routeKind: 'workspace_edit_plan',
      topology: 'orchestrator_worker',
      selectedAgentIds: ['agent-1'],
      modelTier: 'default',
      missingContextKinds: [],
      approvalRequired: true,
      workspaceEdit: 'approval_required',
      webSearch: 'disabled',
      localTools: 'guided',
      canExecuteWithoutHumanDecision: false,
    }),
  };
}

function workspaceWriteAccessEvidence(): WorkspaceWriteAccessEvidence {
  return Object.freeze({
    hasWriteAccess: false,
    workspacePath: '/workspace/project',
    source: 'unavailable',
    evidenceRefs: Object.freeze([]),
  });
}

function openingSnapshot(workspaceWriteAccess: WorkspaceWriteAccessEvidence) {
  return {
    workspacePath: workspaceWriteAccess.workspacePath,
    workspaceWriteAccess,
    requestRef: requestRef(),
    routedPrompt: routedPrompt(),
    routeWorkflowExpectation: routeWorkflowExpectation(),
  };
}

function tracePublisher() {
  return {
    traceEvent: vi.fn(),
  };
}

function sessionBearingRouteCollaboration(runtimeRouteSession: RuntimeRouteSession) {
  return {
    runtimeRouteSession,
    routedPrompt: routedPrompt(),
    routeWorkflowExpectation: routeWorkflowExpectation(),
  };
}

/** Unit-only carrier fixture; composition-issued identity is covered at the composition edge. */
function runtimeRouteSessionFixture() {
  const runtimeRouteSession = Object.freeze({}) as RuntimeRouteSession;
  const closeRuntimeRouteSession = {
    close: vi.fn((_session: RuntimeRouteSession) => undefined),
  };
  return { runtimeRouteSession, closeRuntimeRouteSession };
}

function deferredCompletion() {
  let resolve: (() => void) | undefined;
  const promise = new Promise<void>(settle => {
    resolve = settle;
  });
  return {
    promise,
    resolve() {
      resolve?.();
    },
  };
}

function promptRouteFor(kind: 'model_reply' | 'status_report' | 'workspace_edit_approval') {
  return { answerTarget: vi.fn(() => ({ kind })) };
}

function preparedRouteExecutionAwaiting(completion: ReturnType<typeof deferredCompletion>) {
  const startedResponse = { publish: vi.fn() };
  const answerModel = vi.fn(() => completion.promise);
  const answerStatus = vi.fn(() => completion.promise);
  const prepareWorkspaceEditApproval = vi.fn(() => completion.promise);
  const routeAnswering = PromptRunRouteAnswering.from({
    approvals: {} as never,
    negotiations: {} as never,
    runs: {} as never,
    clientPublisher: {} as never,
    agentRuntimeDriverFactory: {} as never,
    prepareRuntimeExecution: {} as never,
    prepareCompanionAgentTurn: {} as never,
    prepareDynamicWorkflowExecution: {} as never,
    mergeDynamicWorkflowConsensus: {} as never,
    runNegotiationSession: {} as never,
    handoffReloadRequests: {} as never,
    answerModel: answerModel as never,
    answerStatus: answerStatus as never,
    prepareWorkspaceEditApproval: prepareWorkspaceEditApproval as never,
  });
  const routeExecutionHandoff = {
    statusReport: vi.fn(() => ({ branch: 'status' })),
    workspaceEditApproval: vi.fn(() => ({ branch: 'workspace' })),
    modelReply: vi.fn(() => ({ branch: 'model' })),
  };
  const execution = PromptRunPreparedRouteExecution.from({
    approvals: {} as never,
    negotiations: {} as never,
    runs: {} as never,
    clientPublisher: {} as never,
    agentRuntimeDriverFactory: {} as never,
    prepareRuntimeExecution: {} as never,
    prepareCompanionAgentTurn: {} as never,
    prepareDynamicWorkflowExecution: {} as never,
    mergeDynamicWorkflowConsensus: {} as never,
    runNegotiationSession: {} as never,
    handoffReloadRequests: {} as never,
    startedResponse,
    routeAnswering,
  });
  return {
    execution,
    startedResponse,
    routeAnswering,
    routeExecutionHandoff,
    answerers: { answerModel, answerStatus, prepareWorkspaceEditApproval },
  };
}

function terminalCollaborators(input: {
  readonly runtimeRouteSession: RuntimeRouteSession;
  readonly promptRoute: unknown;
  readonly routeExecutionHandoff: unknown;
  readonly closeRuntimeRouteSession: PromptRunSubmissionWorkflowCollaborators['closeRuntimeRouteSession'];
  readonly preparedRouteExecution: PromptRunSubmissionWorkflowCollaborators['preparedRouteExecution'];
}) {
  const workspaceWriteAccess = workspaceWriteAccessEvidence();
  const routeExecutionPreparation = vi.fn(() => ({
    prepare: vi.fn(async () => ({
      orchestratorRun: orchestratorRun(),
      promptRoute: input.promptRoute as never,
      routeExecutionHandoff: input.routeExecutionHandoff as never,
    })),
  }));
  const collaborators = {
    tracePublisher: tracePublisher(),
    closeRuntimeRouteSession: input.closeRuntimeRouteSession,
    cancellationSessions: new InMemoryPromptRunCancellationSessionRegistry(
      input.closeRuntimeRouteSession,
    ),
    openingReadiness: { prepare: vi.fn(async () => openingSnapshot(workspaceWriteAccess)) },
    routeCollaborationReadiness: {
      readiness: vi.fn(async () =>
        PromptRunRouteCollaborationAvailability.from(
          sessionBearingRouteCollaboration(input.runtimeRouteSession),
        ),
      ),
    },
    routeExecutionPreparation,
    preparedRouteExecution: input.preparedRouteExecution,
    failureResponse: { publish: vi.fn() },
    qualitySnapshot: vi.fn(() => undefined),
  } as unknown as PromptRunSubmissionWorkflowCollaborators;
  return { collaborators, routeExecutionPreparation };
}

function reservedLaneContext(input?: {
  readonly claim?: 'claimed' | 'denied' | 'throw';
  readonly fresh?: 'ready' | 'missing' | 'throw';
  readonly transfer?: 'success' | 'missing' | 'throw';
  readonly abandon?: 'success' | 'throw';
  readonly route?: 'available' | 'missing' | 'throw';
  readonly openingFailure?: Error;
  readonly preparationFailure?: Error;
  readonly registrationFailure?: Error;
}) {
  const order: string[] = [];
  const session = runtimeRouteSessionFixture();
  const request = submittedRequest();
  const carrier = Object.freeze({}) as PromptRunShadowModeReservedSubmissionCarrier;
  const preparedReceipt = Object.freeze({});
  const correlation = Object.freeze({
    originalRequestRefId: request.requestRef.id,
    successorRequestRefId: request.requestRef.id,
    successorTaskRefId: request.taskRef?.id,
    claimedPrincipal: Object.freeze({
      connectionId: 'socket-1',
      claimedTeamId: request.teamId,
      claimedUserId: request.userId,
    }),
    coordinationId: 'coordination-1',
    originalOrchestratorRunId: 'orch-old',
    subAgentRunId: 'sub-1',
  });
  const facts = Object.freeze({
    reservationClaim: Object.freeze({}),
    preparedReceipt,
    correlation,
    expiresAt: 10_000,
  }) as PromptRunShadowModeReservedSubmissionFacts;
  const freshDerivation = Object.freeze({
    receipt: Object.freeze({}),
    generation: Object.freeze({}),
  });
  const persistedSuccessor = orchestratorRun();
  const attemptCancellation = Object.freeze({
    cancelAttempt: vi.fn(),
    releaseAttempt: vi.fn(),
  });
  const issueTransition = vi.fn(() => {
    order.push('issue');
  });
  const claimForSubmission = vi.fn(
    (claimInput: {
      readonly carrier: PromptRunShadowModeReservedSubmissionCarrier;
      readonly request: SubmittedPromptRequest;
      readonly connectionId: string;
      readonly accept: (value: PromptRunShadowModeReservedSubmissionFacts) => unknown;
    }) => {
      order.push('claim');
      if (input?.claim === 'throw') throw new Error('private claim failed');
      if (input?.claim === 'denied') return Object.freeze({ status: 'denied' as const });
      return Object.freeze({
        status: 'claimed' as const,
        value: claimInput.accept(facts),
      });
    },
  );
  const deriveForContinuation = vi.fn(() => {
    order.push('fresh');
    if (input?.fresh === 'throw') throw new Error('private fresh derivation failed');
    return input?.fresh === 'missing' ? undefined : freshDerivation;
  });
  const transferAfterPersistence = vi.fn(
    (_transferInput: {
      readonly facts: PromptRunShadowModeReservedSubmissionFacts;
      readonly freshDerivation: typeof freshDerivation;
      readonly persistedSuccessor: OrchestratorRun;
    }) => {
      issueTransition();
      order.push('transfer');
      if (input?.transfer === 'throw') throw new Error('private transfer failed');
      return input?.transfer === 'missing' ? undefined : attemptCancellation;
    },
  );
  const abandonReservedContinuation = vi.fn(() => {
    order.push('abandon');
    if (input?.abandon === 'throw') throw new Error('private abandon failed');
  });
  const shadowBindingLifetime = {
    stageOpeningSeed: vi.fn(),
    createCandidate: vi.fn(),
    attach: vi.fn(),
    discard: vi.fn(),
  };
  const openingReadiness = {
    prepare: vi.fn(async () => {
      order.push('ordinary-opening');
      return openingSnapshot(workspaceWriteAccessEvidence());
    }),
  };
  const reservedOpeningReadiness = {
    prepare: vi.fn(async () => {
      order.push('reserved-opening');
      if (input?.openingFailure !== undefined) throw input.openingFailure;
      return openingSnapshot(workspaceWriteAccessEvidence());
    }),
  };
  const routeCollaborationReadiness = {
    readiness: vi.fn(async () => {
      order.push('route');
      if (input?.route === 'throw') throw new Error('route readiness failed');
      if (input?.route === 'missing') {
        return PromptRunRouteCollaborationAvailability.from(undefined);
      }
      return PromptRunRouteCollaborationAvailability.from(
        sessionBearingRouteCollaboration(session.runtimeRouteSession),
      );
    }),
  };
  const preparedRouteExecution = {
    start: vi.fn(async () => {
      order.push('start');
    }),
  };
  const routeExecutionPrepare = vi.fn(async () => {
    order.push('persisted');
    if (input?.preparationFailure !== undefined) throw input.preparationFailure;
    return {
      orchestratorRun: persistedSuccessor,
      promptRoute: {} as never,
      routeExecutionHandoff: {} as never,
    };
  });
  const cancellationSessionRegistry = new InMemoryPromptRunCancellationSessionRegistry(
    session.closeRuntimeRouteSession,
  );
  const cancellationSessions = {
    register: vi.fn((registration: Parameters<typeof cancellationSessionRegistry.register>[0]) => {
      order.push('register');
      if (input?.registrationFailure !== undefined) throw input.registrationFailure;
      return cancellationSessionRegistry.register(registration);
    }),
    settle: vi.fn((settlement: Parameters<typeof cancellationSessionRegistry.settle>[0]) =>
      cancellationSessionRegistry.settle(settlement),
    ),
    cancel: vi.fn((orchestratorRunId: string) =>
      cancellationSessionRegistry.cancel(orchestratorRunId),
    ),
  };
  const collaborators = {
    tracePublisher: tracePublisher(),
    closeRuntimeRouteSession: session.closeRuntimeRouteSession,
    cancellationSessions,
    shadowBindingLifetime,
    continuationTransfer: {
      claimForSubmission,
      transferAfterPersistence,
      abandonReservedContinuation,
    },
    continuationReadiness: { deriveForContinuation },
    openingReadiness,
    reservedOpeningReadiness,
    routeCollaborationReadiness,
    routeExecutionPreparation: vi.fn(() => ({ prepare: routeExecutionPrepare })),
    preparedRouteExecution,
    failureResponse: { publish: vi.fn() },
    qualitySnapshot: vi.fn(() => undefined),
  } as unknown as PromptRunSubmissionWorkflowCollaborators;

  return {
    carrier,
    abandonReservedContinuation,
    attemptCancellation,
    cancellationSessions,
    collaborators,
    correlation,
    deriveForContinuation,
    facts,
    freshDerivation,
    issueTransition,
    order,
    persistedSuccessor,
    preparedReceipt,
    request,
    shadowBindingLifetime,
    claimForSubmission,
    openingReadiness,
    reservedOpeningReadiness,
    routeCollaborationReadiness,
    routeExecutionPrepare,
    transferAfterPersistence,
    preparedRouteExecution,
  };
}

describe('PromptRunSubmissionWorkflow', () => {
  function communicationActivationContext(input: {
    readonly enabled: boolean;
    readonly commitment?: object;
    readonly executionFailure?: Error;
    readonly executionCompletion?: ReturnType<typeof deferredCompletion>;
  }) {
    const order: string[] = [];
    const commitment = input.commitment;
    const communicationActivation = {
      commit: vi.fn(() => {
        order.push('commit');
        return commitment;
      }),
      executeCommitted: vi.fn(async () => {
        order.push('execute');
        if (input.executionFailure !== undefined) throw input.executionFailure;
        await input.executionCompletion?.promise;
      }),
    };
    const openingReadiness = {
      prepare: vi.fn(async () => {
        order.push('opening');
        return openingSnapshot(workspaceWriteAccessEvidence());
      }),
    };
    const routeCollaborationReadiness = {
      readiness: vi.fn(async () => {
        order.push('route');
        return PromptRunRouteCollaborationAvailability.from(undefined);
      }),
    };
    const routeExecutionPreparation = vi.fn();
    const preparedRouteExecution = { start: vi.fn() };
    const collaborators = {
      communicationModeEnabled: input.enabled,
      communicationActivation,
      continuableRequests: new ContinuablePromptRequests(),
      tracePublisher: tracePublisher(),
      openingReadiness,
      routeCollaborationReadiness,
      routeExecutionPreparation,
      preparedRouteExecution,
      failureResponse: { publish: vi.fn() },
      qualitySnapshot: vi.fn(() => undefined),
    } as unknown as PromptRunSubmissionWorkflowCollaborators;
    return {
      collaborators,
      communicationActivation,
      openingReadiness,
      order,
      preparedRouteExecution,
      routeCollaborationReadiness,
      routeExecutionPreparation,
    };
  }

  it('keeps the exact legacy lane and makes zero activation calls when the flag is false, including invalid values normalized to false', async () => {
    const context = communicationActivationContext({
      enabled: false,
      commitment: Object.freeze({ kind: 'communication' }),
    });

    await PromptRunSubmissionWorkflow.compose(context.collaborators).send(client(), request());

    expect(context.communicationActivation.commit).not.toHaveBeenCalled();
    expect(context.communicationActivation.executeCommitted).not.toHaveBeenCalled();
    expect(context.order).toEqual(['opening', 'route']);
    expect(context.openingReadiness.prepare).toHaveBeenCalledOnce();
    expect(context.openingReadiness.prepare).toHaveBeenCalledWith(request());
    expect(context.routeCollaborationReadiness.readiness).toHaveBeenCalledOnce();
    expect(context.routeExecutionPreparation).not.toHaveBeenCalled();
    expect(context.preparedRouteExecution.start).not.toHaveBeenCalled();
  });

  it('uses the unchanged legacy lane after an enabled synchronous commitment mismatch', async () => {
    const context = communicationActivationContext({ enabled: true });

    await PromptRunSubmissionWorkflow.compose(context.collaborators).send(client(), request());

    expect(context.communicationActivation.commit).toHaveBeenCalledOnce();
    expect(context.communicationActivation.commit).toHaveBeenCalledWith({ request: request() });
    expect(context.communicationActivation.executeCommitted).not.toHaveBeenCalled();
    expect(context.order).toEqual(['commit', 'opening', 'route']);
    expect(context.openingReadiness.prepare).toHaveBeenCalledOnce();
    expect(context.routeCollaborationReadiness.readiness).toHaveBeenCalledOnce();
  });

  it('executes an enabled ordinary commitment without touching opening, route, or prepared legacy collaborators', async () => {
    const commitment = Object.freeze({ kind: 'communication' });
    const context = communicationActivationContext({ enabled: true, commitment });
    const connection = client();

    await PromptRunSubmissionWorkflow.compose(context.collaborators).send(connection, request());

    expect(context.order).toEqual(['commit', 'execute']);
    expect(context.communicationActivation.executeCommitted).toHaveBeenCalledOnce();
    expect(context.communicationActivation.executeCommitted).toHaveBeenCalledWith({
      client: connection,
      commitment,
      continuableRequests: context.collaborators.continuableRequests,
    });
    expect(context.openingReadiness.prepare).not.toHaveBeenCalled();
    expect(context.routeCollaborationReadiness.readiness).not.toHaveBeenCalled();
    expect(context.routeExecutionPreparation).not.toHaveBeenCalled();
    expect(context.preparedRouteExecution.start).not.toHaveBeenCalled();
  });

  it('does not replay any legacy collaborator when committed execution throws', async () => {
    const executionFailure = new Error('committed execution failed');
    const context = communicationActivationContext({
      enabled: true,
      commitment: Object.freeze({ kind: 'communication' }),
      executionFailure,
    });

    await expect(
      PromptRunSubmissionWorkflow.compose(context.collaborators).send(client(), request()),
    ).rejects.toBe(executionFailure);

    expect(context.communicationActivation.executeCommitted).toHaveBeenCalledOnce();
    expect(context.openingReadiness.prepare).not.toHaveBeenCalled();
    expect(context.routeCollaborationReadiness.readiness).not.toHaveBeenCalled();
    expect(context.routeExecutionPreparation).not.toHaveBeenCalled();
    expect(context.preparedRouteExecution.start).not.toHaveBeenCalled();
  });

  it('commits and enters direct execution synchronously before the first await boundary', async () => {
    const completion = deferredCompletion();
    const commitment = Object.freeze({ kind: 'communication' });
    const context = communicationActivationContext({
      enabled: true,
      commitment,
      executionCompletion: completion,
    });

    const sending = PromptRunSubmissionWorkflow.compose(context.collaborators).send(
      client(),
      request(),
    );

    expect(context.order).toEqual(['commit', 'execute']);
    expect(context.communicationActivation.commit).toHaveBeenCalledOnce();
    expect(context.communicationActivation.executeCommitted).toHaveBeenCalledOnce();
    expect(context.openingReadiness.prepare).not.toHaveBeenCalled();

    completion.resolve();
    await sending;
  });

  it.each([
    ['model', 'model_reply', 'answerModel'],
    ['status', 'status_report', 'answerStatus'],
    ['workspace', 'workspace_edit_approval', 'prepareWorkspaceEditApproval'],
  ] as const)(
    'closes exactly once after the %s normal answer branch settles',
    async (_branch, routeKind, answerer) => {
      const session = runtimeRouteSessionFixture();
      const completion = deferredCompletion();
      const prepared = preparedRouteExecutionAwaiting(completion);
      const context = terminalCollaborators({
        runtimeRouteSession: session.runtimeRouteSession,
        promptRoute: promptRouteFor(routeKind),
        routeExecutionHandoff: prepared.routeExecutionHandoff,
        closeRuntimeRouteSession: session.closeRuntimeRouteSession,
        preparedRouteExecution: prepared.execution,
      });

      const sending = PromptRunSubmissionWorkflow.compose(context.collaborators).send(
        client(),
        request(),
      );
      await vi.waitFor(() => expect(prepared.answerers[answerer]).toHaveBeenCalledTimes(1));

      const routePreparationInput =
        context.routeExecutionPreparation.mock.results[0]?.value.prepare.mock.calls[0]?.[0];
      expect(routePreparationInput.routeCollaboration.runtimeRouteSession).toBe(
        session.runtimeRouteSession,
      );
      expect(session.closeRuntimeRouteSession.close).not.toHaveBeenCalled();

      completion.resolve();
      await sending;

      expect(session.closeRuntimeRouteSession.close).toHaveBeenCalledTimes(1);
      expect(session.closeRuntimeRouteSession.close).toHaveBeenCalledWith(
        session.runtimeRouteSession,
      );
    },
  );

  it('captures the returned session before trace publication and closes it when trace publication throws', async () => {
    const session = runtimeRouteSessionFixture();
    const failureResponse = { publish: vi.fn() };
    const workspaceWriteAccess = workspaceWriteAccessEvidence();
    const candidate = Object.freeze({});
    const shadowBindingLifetime = {
      createCandidate: vi.fn(() => ({ status: 'completed', value: candidate })),
      attach: vi.fn(),
      discard: vi.fn(),
    };
    const collaborators = {
      tracePublisher: {
        traceEvent: vi.fn(() => {
          throw new Error('trace failed');
        }),
      },
      closeRuntimeRouteSession: session.closeRuntimeRouteSession,
      shadowBindingLifetime,
      openingReadiness: { prepare: vi.fn(async () => openingSnapshot(workspaceWriteAccess)) },
      routeCollaborationReadiness: {
        readiness: vi.fn(async () =>
          PromptRunRouteCollaborationAvailability.from({
            runtimeRouteSession: session.runtimeRouteSession,
            routedPrompt: routedPrompt(),
            routeWorkflowExpectation: routeWorkflowExpectation(),
          }),
        ),
      },
      routeExecutionPreparation: vi.fn(),
      preparedRouteExecution: { start: vi.fn() },
      failureResponse,
      qualitySnapshot: vi.fn(() => undefined),
    } as unknown as PromptRunSubmissionWorkflowCollaborators;

    await PromptRunSubmissionWorkflow.compose(collaborators).send(client(), request());

    expect(failureResponse.publish).toHaveBeenCalledTimes(1);
    expect(collaborators.routeExecutionPreparation).not.toHaveBeenCalled();
    expect(session.closeRuntimeRouteSession.close).toHaveBeenCalledTimes(1);
    expect(session.closeRuntimeRouteSession.close).toHaveBeenCalledWith(
      session.runtimeRouteSession,
    );
    expect(shadowBindingLifetime.attach).not.toHaveBeenCalled();
    expect(shadowBindingLifetime.discard).toHaveBeenCalledWith(candidate);
  });

  it('discards a live candidate when route collaboration readiness rejects without changing the rejection', async () => {
    const readinessFailure = new Error('route collaboration failed');
    const candidate = Object.freeze({});
    const shadowBindingLifetime = {
      createCandidate: vi.fn(() => ({ status: 'completed', value: candidate })),
      attach: vi.fn(),
      discard: vi.fn(),
    };
    const collaborators = {
      tracePublisher: tracePublisher(),
      shadowBindingLifetime,
      openingReadiness: {
        prepare: vi.fn(async () => openingSnapshot(workspaceWriteAccessEvidence())),
      },
      routeCollaborationReadiness: {
        readiness: vi.fn(async () => {
          throw readinessFailure;
        }),
      },
      routeExecutionPreparation: vi.fn(),
      preparedRouteExecution: { start: vi.fn() },
      failureResponse: { publish: vi.fn() },
      qualitySnapshot: vi.fn(() => undefined),
    } as unknown as PromptRunSubmissionWorkflowCollaborators;

    await expect(
      PromptRunSubmissionWorkflow.compose(collaborators).send(client(), request()),
    ).rejects.toBe(readinessFailure);

    expect(shadowBindingLifetime.discard).toHaveBeenCalledWith(candidate);
    expect(shadowBindingLifetime.attach).not.toHaveBeenCalled();
    expect(collaborators.failureResponse.publish).not.toHaveBeenCalled();
  });

  it('stops before route execution when route collaboration is unavailable', async () => {
    const routeExecutionPreparation = vi.fn();
    const preparedRouteExecution = {
      start: vi.fn(),
    };
    const routeTracePublisher = tracePublisher();
    const workspaceWriteAccess = workspaceWriteAccessEvidence();
    const candidate = Object.freeze({});
    const shadowBindingLifetime = {
      createCandidate: vi.fn(() => ({ status: 'completed', value: candidate })),
      attach: vi.fn(),
      discard: vi.fn(),
    };
    const collaborators = {
      tracePublisher: routeTracePublisher,
      shadowBindingLifetime,
      openingReadiness: {
        prepare: vi.fn(async () => openingSnapshot(workspaceWriteAccess)),
      },
      routeCollaborationReadiness: {
        readiness: vi.fn(async () => PromptRunRouteCollaborationAvailability.from(undefined)),
      },
      routeExecutionPreparation,
      preparedRouteExecution,
      failureResponse: {
        publish: vi.fn(),
      },
      qualitySnapshot: vi.fn(() => undefined),
    } as unknown as PromptRunSubmissionWorkflowCollaborators;

    const connection = client();
    const emit = vi.spyOn(connection, 'emit');

    await PromptRunSubmissionWorkflow.compose(collaborators).send(connection, request());

    expect(collaborators.routeCollaborationReadiness.readiness).toHaveBeenCalledWith(
      expect.objectContaining({
        requestRef: { id: 'req-1', label: 'Request', excerpt: 'docs 문서를 작성해줘.' },
      }),
    );
    const routeReadinessInput =
      collaborators.routeCollaborationReadiness.readiness.mock.calls[0]?.[0];
    expect(routeReadinessInput?.workspaceWriteAccess).toBe(workspaceWriteAccess);
    expect(routeTracePublisher.traceEvent).toHaveBeenCalledWith(
      connection,
      expect.objectContaining({
        event: expect.objectContaining({
          type: 'route_workflow_expectation',
          routeKind: 'model_response',
          topology: 'direct',
          routeWorkflowExpectation: expect.objectContaining({
            routeKind: 'model_response',
          }),
          routeExecutionExpectation: expect.objectContaining({
            approvalRequired: false,
            workspaceEdit: 'disabled',
          }),
        }),
        requestRef: { id: 'req-1', label: 'Request', excerpt: 'docs 문서를 작성해줘.' },
      }),
    );
    const tracePayload = routeTracePublisher.traceEvent.mock.calls[0]?.[1] as Record<
      string,
      unknown
    >;
    expect(tracePayload).toMatchObject({
      event: expect.objectContaining({
        type: 'route_workflow_expectation',
        routeWorkflowExpectation: expect.objectContaining({
          routeKind: 'model_response',
        }),
        routeContract: expect.objectContaining({
          routeKind: 'model_response',
        }),
      }),
    });
    expect(tracePayload).not.toHaveProperty('routeWorkflowExpectation');
    expect(tracePayload).not.toHaveProperty('routeContract');
    expect(emit).not.toHaveBeenCalled();
    expect(routeExecutionPreparation).not.toHaveBeenCalled();
    expect(preparedRouteExecution.start).not.toHaveBeenCalled();
    expect(collaborators.failureResponse.publish).not.toHaveBeenCalled();
    expect(shadowBindingLifetime.attach).not.toHaveBeenCalled();
    expect(shadowBindingLifetime.discard).toHaveBeenCalledOnce();
    expect(shadowBindingLifetime.discard).toHaveBeenCalledWith(candidate);
  });

  it('publishes route workflow trace from the final structured route when collaboration is available', async () => {
    const run = orchestratorRun();
    const session = runtimeRouteSessionFixture();
    const routeExecutionHandoff = {};
    const routeTracePublisher = tracePublisher();
    const workspaceWriteAccess = workspaceWriteAccessEvidence();
    const collaborators = {
      tracePublisher: routeTracePublisher,
      openingReadiness: {
        prepare: vi.fn(async () => openingSnapshot(workspaceWriteAccess)),
      },
      routeCollaborationReadiness: {
        readiness: vi.fn(async () =>
          PromptRunRouteCollaborationAvailability.from({
            runtimeRouteSession: session.runtimeRouteSession,
            routedPrompt: structuredRoutedPrompt(),
            routeWorkflowExpectation: structuredRouteWorkflowExpectation(),
          }),
        ),
      },
      routeExecutionPreparation: vi.fn(() => ({
        prepare: vi.fn(async () => ({
          orchestratorRun: run,
          promptRoute: {} as never,
          routeExecutionHandoff: routeExecutionHandoff as never,
        })),
      })),
      closeRuntimeRouteSession: session.closeRuntimeRouteSession,
      cancellationSessions: new InMemoryPromptRunCancellationSessionRegistry(
        session.closeRuntimeRouteSession,
      ),
      preparedRouteExecution: {
        start: vi.fn(),
      },
      failureResponse: {
        publish: vi.fn(),
      },
      qualitySnapshot: vi.fn(() => undefined),
    } as unknown as PromptRunSubmissionWorkflowCollaborators;

    const connection = client();
    const emit = vi.spyOn(connection, 'emit');

    await PromptRunSubmissionWorkflow.compose(collaborators).send(connection, request());

    const tracePayload = routeTracePublisher.traceEvent.mock.calls[0]?.[1] as Record<
      string,
      unknown
    >;
    const routeReadinessInput =
      collaborators.routeCollaborationReadiness.readiness.mock.calls[0]?.[0];
    expect(routeReadinessInput?.workspaceWriteAccess).toBe(workspaceWriteAccess);
    expect(tracePayload).toMatchObject({
      event: expect.objectContaining({
        type: 'route_workflow_expectation',
        routeKind: 'workspace_edit_plan',
        topology: 'orchestrator_worker',
        routeWorkflowExpectation: expect.objectContaining({
          routeId: 'structured-route',
          workflowRefs: ['loop:opening'],
          findings: ['workflow context prepared'],
          coordinationKinds: ['approval_required', 'multi_agent_topology'],
        }),
        routeContract: expect.objectContaining({
          id: 'structured-route',
          routeKind: 'workspace_edit_plan',
        }),
        routeExecutionExpectation: expect.objectContaining({
          approvalRequired: true,
          workspaceEdit: 'approval_required',
        }),
      }),
    });
    expect(tracePayload).not.toHaveProperty('routeWorkflowExpectation');
    expect(tracePayload).not.toHaveProperty('routeContract');
    expect(emit).not.toHaveBeenCalled();
    expect(collaborators.failureResponse.publish).not.toHaveBeenCalled();
    expect(session.closeRuntimeRouteSession.close).toHaveBeenCalledTimes(1);
  });

  it('publishes failure responses with the prepared orchestrator run when execution fails', async () => {
    const run = orchestratorRun();
    const session = runtimeRouteSessionFixture();
    const failureResponse = {
      publish: vi.fn(() => ({ orchestratorRun: run })),
    };
    const workspaceWriteAccess = workspaceWriteAccessEvidence();
    const collaborators = {
      tracePublisher: tracePublisher(),
      closeRuntimeRouteSession: session.closeRuntimeRouteSession,
      cancellationSessions: new InMemoryPromptRunCancellationSessionRegistry(
        session.closeRuntimeRouteSession,
      ),
      openingReadiness: {
        prepare: vi.fn(async () => openingSnapshot(workspaceWriteAccess)),
      },
      routeCollaborationReadiness: {
        readiness: vi.fn(async () =>
          PromptRunRouteCollaborationAvailability.from({
            runtimeRouteSession: session.runtimeRouteSession,
            routedPrompt: structuredRoutedPrompt(),
            routeWorkflowExpectation: structuredRouteWorkflowExpectation(),
          }),
        ),
      },
      routeExecutionPreparation: vi.fn(() => ({
        prepare: vi.fn(async () => ({
          orchestratorRun: run,
          promptRoute: {} as never,
          routeExecutionHandoff: {} as never,
        })),
      })),
      preparedRouteExecution: {
        start: vi.fn(async () => {
          throw new Error('runtime failed');
        }),
      },
      failureResponse,
      qualitySnapshot: vi.fn(() => undefined),
    } as unknown as PromptRunSubmissionWorkflowCollaborators;

    await PromptRunSubmissionWorkflow.compose(collaborators).send(client(), request());

    expect(failureResponse.publish).toHaveBeenCalledWith(
      expect.objectContaining({
        error: expect.any(Error),
        requestRef: { id: 'req-1', label: 'Request', excerpt: 'docs 문서를 작성해줘.' },
        taskRef: { id: 'task-1', label: 'Task', status: 'running' },
        orchestratorRun: run,
      }),
    );
    expect(session.closeRuntimeRouteSession.close).toHaveBeenCalledTimes(1);
    expect(session.closeRuntimeRouteSession.close).toHaveBeenCalledWith(
      session.runtimeRouteSession,
    );
  });

  it('discards an unattached candidate when route preparation fails and preserves failure publication', async () => {
    const session = runtimeRouteSessionFixture();
    const preparationFailure = new Error('route preparation failed');
    const candidate = Object.freeze({});
    const shadowBindingLifetime = {
      createCandidate: vi.fn(() => ({ status: 'completed', value: candidate })),
      attach: vi.fn(),
      discard: vi.fn(),
    };
    const failureResponse = { publish: vi.fn() };
    const collaborators = {
      tracePublisher: tracePublisher(),
      closeRuntimeRouteSession: session.closeRuntimeRouteSession,
      cancellationSessions: new InMemoryPromptRunCancellationSessionRegistry(
        session.closeRuntimeRouteSession,
      ),
      shadowBindingLifetime,
      openingReadiness: {
        prepare: vi.fn(async () => openingSnapshot(workspaceWriteAccessEvidence())),
      },
      routeCollaborationReadiness: {
        readiness: vi.fn(async () =>
          PromptRunRouteCollaborationAvailability.from(
            sessionBearingRouteCollaboration(session.runtimeRouteSession),
          ),
        ),
      },
      routeExecutionPreparation: vi.fn(() => ({
        prepare: vi.fn(async () => {
          throw preparationFailure;
        }),
      })),
      preparedRouteExecution: { start: vi.fn() },
      failureResponse,
      qualitySnapshot: vi.fn(() => undefined),
    } as unknown as PromptRunSubmissionWorkflowCollaborators;

    await PromptRunSubmissionWorkflow.compose(collaborators).send(client(), request());

    expect(failureResponse.publish).toHaveBeenCalledWith(
      expect.objectContaining({
        error: preparationFailure,
        orchestratorRun: undefined,
      }),
    );
    expect(shadowBindingLifetime.attach).not.toHaveBeenCalled();
    expect(shadowBindingLifetime.discard).toHaveBeenCalledWith(candidate);
    expect(collaborators.preparedRouteExecution.start).not.toHaveBeenCalled();
    expect(session.closeRuntimeRouteSession.close).toHaveBeenCalledOnce();
  });

  it('cancels a never-resolving stream, replies, closes once, and settles the submission', async () => {
    const run = orchestratorRun();
    const session = runtimeRouteSessionFixture();
    const cancellationSessions = new InMemoryPromptRunCancellationSessionRegistry(
      session.closeRuntimeRouteSession,
    );
    const next = vi.fn(() => new Promise<IteratorResult<AgentRuntimeDriverEvent>>(() => undefined));
    const returnIterator = vi.fn(async () => ({ done: true, value: undefined }));
    const events: AsyncIterable<AgentRuntimeDriverEvent> = {
      [Symbol.asyncIterator]: () => ({ next, return: returnIterator }),
    };
    const streamEvent = vi.fn();
    const replyDelta = vi.fn();
    const emitRunTrace = vi.fn();
    let receivedSignal: AbortSignal | undefined;
    const workspaceWriteAccess = workspaceWriteAccessEvidence();
    const collaborators = {
      tracePublisher: tracePublisher(),
      closeRuntimeRouteSession: session.closeRuntimeRouteSession,
      cancellationSessions,
      openingReadiness: { prepare: vi.fn(async () => openingSnapshot(workspaceWriteAccess)) },
      routeCollaborationReadiness: {
        readiness: vi.fn(async () =>
          PromptRunRouteCollaborationAvailability.from({
            runtimeRouteSession: session.runtimeRouteSession,
            routedPrompt: routedPrompt(),
            routeWorkflowExpectation: routeWorkflowExpectation(),
          }),
        ),
      },
      routeExecutionPreparation: vi.fn(() => ({
        prepare: vi.fn(async () => ({
          orchestratorRun: run,
          promptRoute: {} as never,
          routeExecutionHandoff: {} as never,
        })),
      })),
      preparedRouteExecution: {
        start: vi.fn(async (input: { readonly cancellationSignal?: AbortSignal }) => {
          receivedSignal = input.cancellationSignal;
          await consumeUnifiedRuntimeTextStream({
            events,
            client: {} as never,
            runs: {
              isCancelled: () => false,
              appendSubAgentReasoning: (_client: unknown, activeRun: unknown) => activeRun,
              emitRunTrace,
            } as never,
            publisher: { streamEvent, replyDelta } as never,
            orchestratorRun: run,
            subAgentRun: { id: 'sub-1' } as never,
            requestRef: requestRef(),
            cancellationSignal: input.cancellationSignal,
          });
        }),
      },
      failureResponse: { publish: vi.fn() },
      qualitySnapshot: vi.fn(() => undefined),
    } as unknown as PromptRunSubmissionWorkflowCollaborators;

    const sending = PromptRunSubmissionWorkflow.compose(collaborators).send(client(), request());
    await vi.waitFor(() => expect(next).toHaveBeenCalledTimes(1));
    expect(receivedSignal?.aborted).toBe(false);
    expect(cancellationSessions.activeRecordCount()).toBe(1);

    const replyError = vi.fn();
    const cancellation = new RunCancellationWorkflowService(
      {
        getOrchestratorRun: (id: string) => (id === run.id ? run : undefined),
        getSubAgentRun: () => undefined,
        markCancelled: vi.fn(),
        updateOrchestratorRun: (_client, activeRun, patch) => ({ ...activeRun, ...patch }),
        updateSubAgentRun: (_client, activeRun, patch) => ({ ...activeRun, ...patch }),
      },
      { cancelWorkspaceApprovalsForRun: () => [] },
      {
        requestRefById: id => ({ id, label: 'Request', excerpt: 'docs' }),
        taskRefByRequestId: () => undefined,
      },
      { approvalUpdated: vi.fn(), replyError },
      cancellationSessions,
    );
    cancellation.cancel(client(), { runId: run.id });

    await Promise.race([
      sending,
      new Promise<never>((_resolve, reject) => {
        setTimeout(() => reject(new Error('submission did not settle after cancel')), 100);
      }),
    ]);

    expect(receivedSignal?.aborted).toBe(true);
    expect(replyError).toHaveBeenCalledTimes(1);
    expect(returnIterator).toHaveBeenCalledTimes(1);
    expect(session.closeRuntimeRouteSession.close).toHaveBeenCalledTimes(1);
    expect(cancellationSessions.activeRecordCount()).toBe(0);
    expect(streamEvent).not.toHaveBeenCalled();
    expect(replyDelta).not.toHaveBeenCalled();
    expect(emitRunTrace).not.toHaveBeenCalled();
    expect(collaborators.failureResponse.publish).not.toHaveBeenCalled();
  });

  it('attaches the staged shadow candidate only after persisted run preparation and transfers attempt cleanup', async () => {
    const session = runtimeRouteSessionFixture();
    const preparedRouteExecution = { start: vi.fn(async () => undefined) };
    const context = terminalCollaborators({
      runtimeRouteSession: session.runtimeRouteSession,
      promptRoute: {} as never,
      routeExecutionHandoff: {} as never,
      closeRuntimeRouteSession: session.closeRuntimeRouteSession,
      preparedRouteExecution,
    });
    const candidate = Object.freeze({});
    const attemptCancellation = {
      cancelAttempt: vi.fn(),
      releaseAttempt: vi.fn(),
    };
    const shadowBindingLifetime = {
      createCandidate: vi.fn(() => ({ status: 'completed', value: candidate })),
      attach: vi.fn(() => ({
        status: 'completed',
        value: { attemptCancellation },
      })),
      discard: vi.fn(() => ({ status: 'unavailable', reason: 'candidate_missing' })),
    };
    const register = vi.spyOn(context.collaborators.cancellationSessions, 'register');

    await PromptRunSubmissionWorkflow.compose({
      ...context.collaborators,
      shadowBindingLifetime: shadowBindingLifetime as never,
    }).send(client(), request());

    expect(shadowBindingLifetime.createCandidate).toHaveBeenCalledWith(
      expect.objectContaining({
        requestRefId: 'req-1',
        taskRefId: 'task-1',
        claimedPrincipal: {
          connectionId: 'socket-1',
          claimedTeamId: 'team-1',
          claimedUserId: 'user-1',
        },
        expiresAt: expect.any(Number),
      }),
    );
    expect(shadowBindingLifetime.attach).toHaveBeenCalledWith({
      candidate,
      persistedOrchestratorRunId: 'orch-1',
    });
    const prepare = context.routeExecutionPreparation.mock.results[0]?.value.prepare;
    expect(prepare.mock.invocationCallOrder[0]).toBeLessThan(
      shadowBindingLifetime.attach.mock.invocationCallOrder[0]!,
    );
    expect(register).toHaveBeenCalledWith({
      orchestratorRunId: 'orch-1',
      runtimeRouteSession: session.runtimeRouteSession,
      attemptCancellation,
    });
    expect(register.mock.invocationCallOrder[0]).toBeLessThan(
      preparedRouteExecution.start.mock.invocationCallOrder[0]!,
    );
    expect(attemptCancellation.releaseAttempt).toHaveBeenCalledOnce();
    expect(attemptCancellation.cancelAttempt).not.toHaveBeenCalled();
    expect(shadowBindingLifetime.discard).toHaveBeenCalledWith(candidate);
    expect(context.collaborators.failureResponse.publish).not.toHaveBeenCalled();
  });

  it('cancels an attached attempt when cancellation registration fails without replacing that failure', async () => {
    const session = runtimeRouteSessionFixture();
    const failureResponse = { publish: vi.fn() };
    const candidate = Object.freeze({});
    const attemptCancellation = {
      cancelAttempt: vi.fn(() => {
        throw new Error('private cleanup failed');
      }),
      releaseAttempt: vi.fn(),
    };
    const registrationFailure = new Error('registration failed');
    const shadowBindingLifetime = {
      createCandidate: vi.fn(() => ({ status: 'completed', value: candidate })),
      attach: vi.fn(() => ({
        status: 'completed',
        value: { attemptCancellation },
      })),
      discard: vi.fn(),
    };
    const collaborators = {
      tracePublisher: tracePublisher(),
      closeRuntimeRouteSession: session.closeRuntimeRouteSession,
      cancellationSessions: {
        register: vi.fn(() => {
          throw registrationFailure;
        }),
        settle: vi.fn(),
        cancel: vi.fn(),
      },
      shadowBindingLifetime,
      openingReadiness: {
        prepare: vi.fn(async () => openingSnapshot(workspaceWriteAccessEvidence())),
      },
      routeCollaborationReadiness: {
        readiness: vi.fn(async () =>
          PromptRunRouteCollaborationAvailability.from(
            sessionBearingRouteCollaboration(session.runtimeRouteSession),
          ),
        ),
      },
      routeExecutionPreparation: vi.fn(() => ({
        prepare: vi.fn(async () => ({
          orchestratorRun: orchestratorRun(),
          promptRoute: {} as never,
          routeExecutionHandoff: {} as never,
        })),
      })),
      preparedRouteExecution: { start: vi.fn() },
      failureResponse,
      qualitySnapshot: vi.fn(() => undefined),
    } as unknown as PromptRunSubmissionWorkflowCollaborators;

    await PromptRunSubmissionWorkflow.compose(collaborators).send(client(), request());

    expect(attemptCancellation.cancelAttempt).toHaveBeenCalledOnce();
    expect(failureResponse.publish).toHaveBeenCalledWith(
      expect.objectContaining({
        error: registrationFailure,
        orchestratorRun: expect.objectContaining({ id: 'orch-1' }),
      }),
    );
    expect(collaborators.preparedRouteExecution.start).not.toHaveBeenCalled();
    expect(shadowBindingLifetime.discard).toHaveBeenCalledOnce();
    expect(shadowBindingLifetime.discard).toHaveBeenCalledWith(candidate);
    expect(session.closeRuntimeRouteSession.close).toHaveBeenCalledOnce();
  });

  it.each(['no_seed', 'create', 'attach', 'discard'] as const)(
    'contains a private shadow %s failure and preserves successful execution',
    async failingOperation => {
      const session = runtimeRouteSessionFixture();
      const preparedRouteExecution = { start: vi.fn(async () => undefined) };
      const context = terminalCollaborators({
        runtimeRouteSession: session.runtimeRouteSession,
        promptRoute: {} as never,
        routeExecutionHandoff: {} as never,
        closeRuntimeRouteSession: session.closeRuntimeRouteSession,
        preparedRouteExecution,
      });
      const candidate = Object.freeze({});
      const shadowBindingLifetime = {
        createCandidate: vi.fn(() => {
          if (failingOperation === 'create') throw new Error('private create failed');
          if (failingOperation === 'no_seed') {
            return { status: 'unavailable', reason: 'opening_seed_missing' };
          }
          return { status: 'completed', value: candidate };
        }),
        attach: vi.fn(() => {
          if (failingOperation === 'attach') throw new Error('private attach failed');
          return { status: 'unavailable', reason: 'candidate_missing' };
        }),
        discard: vi.fn(() => {
          if (failingOperation === 'discard') throw new Error('private discard failed');
          return { status: 'completed', value: undefined };
        }),
      };

      await expect(
        PromptRunSubmissionWorkflow.compose({
          ...context.collaborators,
          shadowBindingLifetime: shadowBindingLifetime as never,
        }).send(client(), request()),
      ).resolves.toBeUndefined();

      expect(preparedRouteExecution.start).toHaveBeenCalledOnce();
      expect(context.collaborators.failureResponse.publish).not.toHaveBeenCalled();
      expect(session.closeRuntimeRouteSession.close).toHaveBeenCalledOnce();
      if (failingOperation === 'create' || failingOperation === 'no_seed') {
        expect(shadowBindingLifetime.attach).not.toHaveBeenCalled();
        expect(shadowBindingLifetime.discard).not.toHaveBeenCalled();
      } else {
        expect(shadowBindingLifetime.discard).toHaveBeenCalledWith(candidate);
      }
    },
  );

  it('claims the exact reserved lane, transfers the exact persisted successor synchronously, and skips every ordinary binding edge', async () => {
    const context = reservedLaneContext();
    const connection = client();
    const communicationActivation = {
      commit: vi.fn(() => Object.freeze({ kind: 'communication' })),
      executeCommitted: vi.fn(async () => undefined),
    };
    const workflow = PromptRunSubmissionWorkflow.compose({
      ...context.collaborators,
      communicationModeEnabled: true,
      communicationActivation,
      continuableRequests: new ContinuablePromptRequests(),
    });

    const sending = workflow.sendReservedContinuation(connection, context.request, context.carrier);

    expect(context.claimForSubmission).toHaveBeenCalledWith({
      carrier: context.carrier,
      request: context.request,
      connectionId: connection.id,
      accept: expect.any(Function),
    });
    const claimInput = context.claimForSubmission.mock.calls[0]?.[0];
    expect(claimInput?.carrier).toBe(context.carrier);
    expect(claimInput?.request).toBe(context.request);
    expect(context.order).toEqual(['claim', 'reserved-opening']);

    await sending;

    expect(context.order).toEqual([
      'claim',
      'reserved-opening',
      'fresh',
      'route',
      'persisted',
      'issue',
      'transfer',
      'register',
      'start',
    ]);
    expect(context.openingReadiness.prepare).not.toHaveBeenCalled();
    expect(context.reservedOpeningReadiness.prepare).toHaveBeenCalledWith(context.request);
    expect(communicationActivation.commit).not.toHaveBeenCalled();
    expect(communicationActivation.executeCommitted).not.toHaveBeenCalled();
    expect(context.deriveForContinuation).toHaveBeenCalledWith(
      context.preparedReceipt,
      context.correlation,
    );
    expect(context.deriveForContinuation.mock.calls[0]?.[0]).toBe(context.preparedReceipt);
    expect(context.deriveForContinuation.mock.calls[0]?.[1]).toBe(context.correlation);
    expect(context.transferAfterPersistence).toHaveBeenCalledOnce();
    const transferInput = context.transferAfterPersistence.mock.calls[0]?.[0];
    expect(transferInput?.facts).toBe(context.facts);
    expect(transferInput?.freshDerivation).toBe(context.freshDerivation);
    expect(transferInput?.persistedSuccessor).toBe(context.persistedSuccessor);
    expect(context.cancellationSessions.register).toHaveBeenCalledWith({
      orchestratorRunId: context.persistedSuccessor.id,
      runtimeRouteSession: expect.any(Object),
      attemptCancellation: context.attemptCancellation,
    });
    expect(context.abandonReservedContinuation).not.toHaveBeenCalled();
    expect(context.shadowBindingLifetime.stageOpeningSeed).not.toHaveBeenCalled();
    expect(context.shadowBindingLifetime.createCandidate).not.toHaveBeenCalled();
    expect(context.shadowBindingLifetime.attach).not.toHaveBeenCalled();
    expect(context.shadowBindingLifetime.discard).not.toHaveBeenCalled();
    expect(context.preparedRouteExecution.start).toHaveBeenCalledOnce();
    expect(context.collaborators.failureResponse.publish).not.toHaveBeenCalled();
  });

  it.each([
    ['denied mismatch or expiry', 'denied', 'ready', false],
    ['throwing transfer owner', 'throw', 'ready', false],
    ['missing fresh derivation', 'claimed', 'missing', true],
    ['throwing fresh derivation', 'claimed', 'throw', true],
  ] as const)(
    'keeps the %s reserved lane suppressed while preserving effective execution',
    async (_case, claim, fresh, expectsFreshAttempt) => {
      const context = reservedLaneContext({ claim, fresh });

      await expect(
        PromptRunSubmissionWorkflow.compose(context.collaborators).sendReservedContinuation(
          client(),
          context.request,
          context.carrier,
        ),
      ).resolves.toBeUndefined();

      expect(context.deriveForContinuation).toHaveBeenCalledTimes(expectsFreshAttempt ? 1 : 0);
      expect(context.routeCollaborationReadiness.readiness).toHaveBeenCalledOnce();
      expect(context.preparedRouteExecution.start).toHaveBeenCalledOnce();
      expect(context.shadowBindingLifetime.stageOpeningSeed).not.toHaveBeenCalled();
      expect(context.shadowBindingLifetime.createCandidate).not.toHaveBeenCalled();
      expect(context.shadowBindingLifetime.attach).not.toHaveBeenCalled();
      expect(context.shadowBindingLifetime.discard).not.toHaveBeenCalled();
      expect(context.collaborators.failureResponse.publish).not.toHaveBeenCalled();
      expect(context.abandonReservedContinuation).toHaveBeenCalledTimes(
        claim === 'claimed' ? 1 : 0,
      );
    },
  );

  it.each(['missing', 'throw'] as const)(
    'abandons a %s pre-transfer failure and registers the unchanged successor unbound',
    async transfer => {
      const context = reservedLaneContext({ transfer });

      await expect(
        PromptRunSubmissionWorkflow.compose(context.collaborators).sendReservedContinuation(
          client(),
          context.request,
          context.carrier,
        ),
      ).resolves.toBeUndefined();

      expect(context.order).toEqual([
        'claim',
        'reserved-opening',
        'fresh',
        'route',
        'persisted',
        'issue',
        'transfer',
        'abandon',
        'register',
        'start',
      ]);
      expect(context.abandonReservedContinuation).toHaveBeenCalledOnce();
      expect(context.abandonReservedContinuation).toHaveBeenCalledWith(context.facts);
      expect(context.cancellationSessions.register).toHaveBeenCalledWith({
        orchestratorRunId: context.persistedSuccessor.id,
        runtimeRouteSession: expect.any(Object),
      });
      expect(context.attemptCancellation.cancelAttempt).not.toHaveBeenCalled();
      expect(context.preparedRouteExecution.start).toHaveBeenCalledOnce();
      expect(context.collaborators.failureResponse.publish).not.toHaveBeenCalled();
      expect(context.shadowBindingLifetime.stageOpeningSeed).not.toHaveBeenCalled();
      expect(context.shadowBindingLifetime.createCandidate).not.toHaveBeenCalled();
      expect(context.shadowBindingLifetime.attach).not.toHaveBeenCalled();
      expect(context.shadowBindingLifetime.discard).not.toHaveBeenCalled();
    },
  );

  it('abandons a reserved successor when route collaboration is unavailable', async () => {
    const context = reservedLaneContext({ route: 'missing' });

    await expect(
      PromptRunSubmissionWorkflow.compose(context.collaborators).sendReservedContinuation(
        client(),
        context.request,
        context.carrier,
      ),
    ).resolves.toBeUndefined();

    expect(context.order).toEqual(['claim', 'reserved-opening', 'fresh', 'route', 'abandon']);
    expect(context.abandonReservedContinuation).toHaveBeenCalledWith(context.facts);
    expect(context.routeExecutionPrepare).not.toHaveBeenCalled();
    expect(context.transferAfterPersistence).not.toHaveBeenCalled();
    expect(context.cancellationSessions.register).not.toHaveBeenCalled();
    expect(context.preparedRouteExecution.start).not.toHaveBeenCalled();
    expect(context.shadowBindingLifetime.stageOpeningSeed).not.toHaveBeenCalled();
    expect(context.shadowBindingLifetime.createCandidate).not.toHaveBeenCalled();
    expect(context.shadowBindingLifetime.attach).not.toHaveBeenCalled();
    expect(context.shadowBindingLifetime.discard).not.toHaveBeenCalled();
  });

  it('contains private abandon failure without replacing route-readiness rejection', async () => {
    const context = reservedLaneContext({ route: 'throw', abandon: 'throw' });

    await expect(
      PromptRunSubmissionWorkflow.compose(context.collaborators).sendReservedContinuation(
        client(),
        context.request,
        context.carrier,
      ),
    ).rejects.toThrow('route readiness failed');

    expect(context.order).toEqual(['claim', 'reserved-opening', 'fresh', 'route', 'abandon']);
    expect(context.abandonReservedContinuation).toHaveBeenCalledOnce();
    expect(context.transferAfterPersistence).not.toHaveBeenCalled();
    expect(context.cancellationSessions.register).not.toHaveBeenCalled();
  });

  it('abandons after persistence failure while preserving the established failure response', async () => {
    const preparationFailure = new Error('persistence failed');
    const context = reservedLaneContext({ preparationFailure });

    await expect(
      PromptRunSubmissionWorkflow.compose(context.collaborators).sendReservedContinuation(
        client(),
        context.request,
        context.carrier,
      ),
    ).resolves.toBeUndefined();

    expect(context.order).toEqual([
      'claim',
      'reserved-opening',
      'fresh',
      'route',
      'persisted',
      'abandon',
    ]);
    expect(context.abandonReservedContinuation).toHaveBeenCalledWith(context.facts);
    expect(context.transferAfterPersistence).not.toHaveBeenCalled();
    expect(context.cancellationSessions.register).not.toHaveBeenCalled();
    expect(context.preparedRouteExecution.start).not.toHaveBeenCalled();
    expect(context.collaborators.failureResponse.publish).toHaveBeenCalledWith(
      expect.objectContaining({ error: preparationFailure, orchestratorRun: undefined }),
    );
  });

  it('cancels the transferred successor attempt exactly once when registration fails', async () => {
    const registrationFailure = new Error('registration failed');
    const context = reservedLaneContext({ registrationFailure });

    await expect(
      PromptRunSubmissionWorkflow.compose(context.collaborators).sendReservedContinuation(
        client(),
        context.request,
        context.carrier,
      ),
    ).resolves.toBeUndefined();

    expect(context.order).toEqual([
      'claim',
      'reserved-opening',
      'fresh',
      'route',
      'persisted',
      'issue',
      'transfer',
      'register',
    ]);
    expect(context.cancellationSessions.register).toHaveBeenCalledWith({
      orchestratorRunId: context.persistedSuccessor.id,
      runtimeRouteSession: expect.any(Object),
      attemptCancellation: context.attemptCancellation,
    });
    expect(context.attemptCancellation.cancelAttempt).toHaveBeenCalledOnce();
    expect(context.attemptCancellation.releaseAttempt).not.toHaveBeenCalled();
    expect(context.abandonReservedContinuation).not.toHaveBeenCalled();
    expect(context.preparedRouteExecution.start).not.toHaveBeenCalled();
    expect(context.collaborators.failureResponse.publish).toHaveBeenCalledWith(
      expect.objectContaining({
        error: registrationFailure,
        orchestratorRun: context.persistedSuccessor,
      }),
    );
  });

  it('has no asynchronous edge from reserved transfer through cancellation registration', () => {
    const source = readFileSync(
      new URL('./prompt-run-submission-workflow.ts', import.meta.url),
      'utf8',
    );
    const transferCall = source.indexOf('attachedAttemptCancellation = this.transferReservedLane(');
    const registerCall = source.indexOf(
      'this.collaborators.cancellationSessions.register',
      transferCall,
    );
    expect(transferCall).toBeGreaterThan(-1);
    expect(registerCall).toBeGreaterThan(transferCall);
    expect(source.slice(transferCall, registerCall)).not.toMatch(
      /\bawait\b|\.then\s*\(|queueMicrotask|Promise\./,
    );

    const helperStart = source.indexOf('private transferReservedLane(');
    const coordinatorCall = source.indexOf(
      'this.collaborators.continuationTransfer.transferAfterPersistence',
      helperStart,
    );
    const helperEnd = source.indexOf('private abandonReservedLane(', coordinatorCall);
    expect(helperStart).toBeGreaterThan(-1);
    expect(coordinatorCall).toBeGreaterThan(helperStart);
    expect(helperEnd).toBeGreaterThan(coordinatorCall);
    expect(source.slice(coordinatorCall, helperEnd)).not.toMatch(
      /\bawait\b|\.then\s*\(|queueMicrotask|Promise\./,
    );
  });

  it('preserves a reserved opening rejection after the synchronous claim without touching ordinary binding', async () => {
    const openingFailure = new Error('reserved opening failed');
    const context = reservedLaneContext({ openingFailure });

    const sending = PromptRunSubmissionWorkflow.compose(
      context.collaborators,
    ).sendReservedContinuation(client(), context.request, context.carrier);

    expect(context.order).toEqual(['claim', 'reserved-opening']);
    await expect(sending).rejects.toBe(openingFailure);
    expect(context.deriveForContinuation).not.toHaveBeenCalled();
    expect(context.routeCollaborationReadiness.readiness).not.toHaveBeenCalled();
    expect(context.shadowBindingLifetime.stageOpeningSeed).not.toHaveBeenCalled();
    expect(context.shadowBindingLifetime.createCandidate).not.toHaveBeenCalled();
    expect(context.shadowBindingLifetime.attach).not.toHaveBeenCalled();
    expect(context.shadowBindingLifetime.discard).not.toHaveBeenCalled();
    expect(context.abandonReservedContinuation).toHaveBeenCalledOnce();
    expect(context.abandonReservedContinuation).toHaveBeenCalledWith(context.facts);
  });
});
