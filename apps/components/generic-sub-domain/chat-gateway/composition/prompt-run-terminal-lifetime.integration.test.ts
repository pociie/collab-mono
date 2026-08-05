import { describe, expect, it, vi } from 'vitest';
import type { ContextEvidenceContinuationCommand } from '../domain/coordination/index.js';
import type {
  OrchestratorRun,
  PromptRunRequestRef,
  SubAgentRun,
} from '../domain/prompt-run/index.js';
import { PromptRunPreExecutionBlock } from '../domain/prompt-run/index.js';
import type { RuntimeRouteSession } from '../application/ports/inbound/chat-runtime-use-case-ports.js';
import type { PromptRunSubmissionWorkflowCollaborators } from '../application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.js';
import { PromptRunSubmissionWorkflow } from '../application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.js';
import { PromptRunRouteCollaborationAvailability } from '../domain/prompt-run/index.js';
import { PromptRunPreparedRouteExecution } from '../application/use-cases/chat-prompt/prompt-run/prepared/prompt-run-prepared-route-execution.js';
import { PromptRunRouteAnswering } from '../application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-answering.js';
import { ModelReplyResponse } from '../application/use-cases/chat-prompt/model-reply/model-reply-response.js';
import { PromptRunPreExecutionInterruptionResponse } from '../application/use-cases/chat-prompt/pre-execution/prompt-run-pre-execution-interruption-response.js';
import { InMemoryPromptRunCancellationSessionRegistry } from '../adapters/outbound/memory/in-memory-prompt-run-cancellation-session-registry.js';
import { createChatGatewayRuntimeExecutionPreparationUseCases } from './runtime-collaboration.providers.js';
import {
  InMemoryPromptRunShadowModeBindingRegistry,
  InMemoryPromptRunShadowModeBindingSeedAuthority,
  InMemoryPromptRunShadowModeFreshDerivationAuthority,
} from '../adapters/outbound/memory/in-memory-prompt-run-shadow-mode-binding-registry.js';
import type { PromptRunShadowModeBindingSeed } from '../application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import { PromptRunShadowModeBindingLifetimeOwner } from '../application/use-cases/chat-prompt/prompt-run/lifetime/prompt-run-shadow-mode-binding-lifetime-owner.js';
import { RunRegistryService } from '../application/use-cases/chat-prompt/run/run-registry.service.js';
import { InMemoryPromptRunShadowModePreparedSuccessorAuthority } from '../adapters/outbound/memory/in-memory-prompt-run-shadow-mode-prepared-successor-authority.js';
import { PromptRunShadowModePreparedSuccessorOwner } from '../application/use-cases/chat-prompt/prompt-run/context/prompt-run-shadow-mode-prepared-successor.js';
import {
  PromptRunShadowModeContinuationTransferCoordinator,
  type PromptRunShadowModeReservedSubmissionCarrier,
} from '../application/use-cases/chat-prompt/prompt-run/context/prompt-run-shadow-mode-continuation-transfer-coordinator.js';
import { PromptRunShadowModeRunCancellationAuthority } from '../application/use-cases/chat-prompt/prompt-run/lifetime/prompt-run-shadow-mode-run-cancellation-authority.js';
import { PromptRunShadowModeTransitionAuthorizer } from '../application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-transition-authorizer.js';
import type { PromptRunShadowModeFreshContinuationDerivation } from '../application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-readiness.js';

type RuntimeComposition = ReturnType<typeof createChatGatewayRuntimeExecutionPreparationUseCases>;

const requestRef: PromptRunRequestRef = {
  id: 'req-terminal-lifetime',
  label: 'Request',
  excerpt: 'prove terminal lifetime',
};

function bindingSeed(): PromptRunShadowModeBindingSeed {
  return {
    schemaVersion: 1,
    mode: 'single_task',
    policyVersion: 'mode-routing-v1',
    workstreams: ['implementation'],
    capabilityRequests: [],
    capabilityDecision: {
      decision: 'allow',
      allowedCapabilityIds: [],
      degradedCapabilityIds: [],
      deniedCapabilityIds: [],
      requiredActions: [],
      zeroGrant: true,
    },
    workspaceStatus: 'unavailable',
    budget: {
      contextTokenBudget: 1,
      costBudget: 1,
      workerBudget: 1,
      retryBudget: 0,
      loopBudget: 0,
      parallelismBudget: 1,
    },
    evidenceRefs: ['purpose:single_task'],
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  };
}

const orchestratorRun: OrchestratorRun = {
  id: 'orchestrator-terminal-lifetime',
  requestRefId: requestRef.id,
  userInstruction: requestRef.excerpt,
  status: 'running',
  contextRefs: [],
  subAgentRunIds: ['subagent-terminal-lifetime'],
  createdAt: 1,
};

const subAgentRun: SubAgentRun = {
  id: 'subagent-terminal-lifetime',
  orchestratorRunId: orchestratorRun.id,
  label: 'Model reply',
  purpose: 'answer',
  instruction: requestRef.excerpt,
  status: 'running',
  contextRefs: [],
  createdAt: 2,
};

function client() {
  return {
    id: 'socket-terminal-lifetime',
    emit: vi.fn(),
  };
}

function submissionRequest() {
  return {
    teamId: 'team-terminal-lifetime',
    userId: 'user-terminal-lifetime',
    content: requestRef.excerpt,
    history: [],
    taskRef: {
      id: 'task-terminal-lifetime',
      label: 'Task',
      status: 'running' as const,
    },
  };
}

function routedPrompt() {
  return {
    routeContext: () => ({
      routingRouteSnapshot: () => ({
        id: 'route-terminal-lifetime',
        routeKind: 'model_response',
        topology: 'direct',
        classifier: 'deterministic',
        confidence: 1,
        evidenceRefs: [],
        policyRuleIds: [],
      }),
    }),
    routeExecutionExpectation: () => ({
      routeId: 'route-terminal-lifetime',
      routeKind: 'model_response',
      topology: 'direct',
      selectedAgentIds: [],
      modelTier: 'default',
      missingContextKinds: [],
      approvalRequired: false,
      workspaceEdit: 'disabled',
      webSearch: 'disabled',
      localTools: 'guided',
      canExecuteWithoutHumanDecision: true,
    }),
  };
}

const routeWorkflowExpectation = {
  routeId: 'route-terminal-lifetime',
  requestRefId: requestRef.id,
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

function promptRoute(kind: 'model_reply' | 'status_report' | 'workspace_edit_approval') {
  return { answerTarget: () => ({ kind }) };
}

function deferredCompletion() {
  let resolve: (() => void) | undefined;
  const promise = new Promise<void>(settle => {
    resolve = settle;
  });
  return {
    promise,
    resolve: () => resolve?.(),
  };
}

function bindFullExecution(
  composition: RuntimeComposition,
  runtimeRouteSession: RuntimeRouteSession,
): void {
  composition.prepareRuntimeExecution.conduct({
    id: 'runtime-preparation-terminal-lifetime',
    requestRefId: requestRef.id,
    runId: subAgentRun.id,
    manifestId: 'manifest-terminal-lifetime',
    route: 'model_response',
    content: requestRef.excerpt,
    workAreaIds: [],
    boundFlowIds: [],
    primaryFlowId: 'flow-terminal-lifetime',
    agentSource: 'dynamic-fallback',
    toolPolicy: {},
    runtimeRouteSession,
  });
}

function containsIdentity(value: unknown, target: object, seen = new Set<object>()): boolean {
  if (value === target) return true;
  if (typeof value !== 'object' || value === null || seen.has(value)) return false;
  seen.add(value);
  return Reflect.ownKeys(value).some(key =>
    containsIdentity((value as Record<PropertyKey, unknown>)[key], target, seen),
  );
}

function submissionCollaborators(input: {
  readonly runtimeRouteSession: RuntimeRouteSession;
  readonly closeRuntimeRouteSession: PromptRunSubmissionWorkflowCollaborators['closeRuntimeRouteSession'];
  readonly preparedRouteExecution: PromptRunSubmissionWorkflowCollaborators['preparedRouteExecution'];
  readonly promptRoute: unknown;
  readonly routeExecutionHandoff: unknown;
  readonly traceEvent: ReturnType<typeof vi.fn>;
}) {
  const routePreparationInputs: unknown[] = [];
  const cancellationSessions = new InMemoryPromptRunCancellationSessionRegistry(
    input.closeRuntimeRouteSession,
  );
  const collaborators = {
    tracePublisher: { traceEvent: input.traceEvent },
    closeRuntimeRouteSession: input.closeRuntimeRouteSession,
    cancellationSessions,
    openingReadiness: {
      prepare: vi.fn(async () => ({
        workspacePath: '/workspace/project',
        workspaceWriteAccess: {
          hasWriteAccess: false,
          workspacePath: '/workspace/project',
          source: 'unavailable',
          evidenceRefs: [],
        },
        requestRef,
        routedPrompt: routedPrompt(),
        routeWorkflowExpectation,
      })),
    },
    routeCollaborationReadiness: {
      readiness: vi.fn(async () =>
        PromptRunRouteCollaborationAvailability.from({
          runtimeRouteSession: input.runtimeRouteSession,
          routedPrompt: routedPrompt(),
          routeWorkflowExpectation,
        }),
      ),
    },
    routeExecutionPreparation: vi.fn(() => ({
      prepare: vi.fn(async (preparationInput: unknown) => {
        routePreparationInputs.push(preparationInput);
        return {
          orchestratorRun,
          promptRoute: input.promptRoute,
          routeExecutionHandoff: input.routeExecutionHandoff,
        };
      }),
    })),
    preparedRouteExecution: input.preparedRouteExecution,
    failureResponse: { publish: vi.fn() },
    qualitySnapshot: vi.fn(() => undefined),
  } as unknown as PromptRunSubmissionWorkflowCollaborators;
  return { collaborators, routePreparationInputs, cancellationSessions };
}

function preparedRouteExecution(input: {
  readonly answerModel: (value: never) => Promise<void>;
  readonly answerStatus?: (value: never) => Promise<void>;
  readonly prepareWorkspaceEditApproval?: (value: never) => Promise<void>;
}) {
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
    answerModel: input.answerModel,
    answerStatus: input.answerStatus ?? input.answerModel,
    prepareWorkspaceEditApproval: input.prepareWorkspaceEditApproval ?? input.answerModel,
  });
  return PromptRunPreparedRouteExecution.from({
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
    startedResponse: { publish: vi.fn() },
    routeAnswering,
  });
}

function normalRouteExecutionHandoff(runtimeRouteSession: RuntimeRouteSession) {
  const handoff = () => ({ runtimeRouteSession });
  return {
    modelReply: handoff,
    statusReport: handoff,
    workspaceEditApproval: handoff,
  };
}

type ReservedTransferFailure = 'none' | 'pre_consume' | 'registration';

function continuationCommand(input: {
  readonly predecessor: OrchestratorRun;
  readonly subAgent: SubAgentRun;
}): ContextEvidenceContinuationCommand {
  return {
    kind: 'resume_with_context_evidence',
    status: 'ready',
    requestRefId: requestRef.id,
    orchestratorRunId: input.predecessor.id,
    subAgentRunId: input.subAgent.id,
    coordinationId: 'coordination-terminal-lifetime',
    evidenceKind: 'coordination_response',
    loadedContext: [
      {
        kind: 'coordination_response',
        label: 'Reviewed continuation',
        excerpt: 'Continue with the reviewed scope.',
        sourceRef: 'coordination-terminal-lifetime',
      },
    ],
  };
}

function reservedSubmissionRequest() {
  return {
    ...submissionRequest(),
    requestRef,
  };
}

function reservedTransferHarness(
  input: {
    readonly failure?: ReservedTransferFailure;
    readonly holdStart?: boolean;
  } = {},
) {
  const failure = input.failure ?? 'none';
  const now = 100;
  const order: string[] = [];
  const request = reservedSubmissionRequest();
  const connection = client();
  const predecessor: OrchestratorRun = {
    id: 'orchestrator-terminal-predecessor',
    requestRefId: requestRef.id,
    taskRef: request.taskRef,
    userInstruction: 'Original instruction',
    status: 'running',
    contextRefs: [],
    subAgentRunIds: ['subagent-terminal-predecessor'],
    createdAt: 1,
  };
  const oldSubAgent: SubAgentRun = {
    id: 'subagent-terminal-predecessor',
    orchestratorRunId: predecessor.id,
    label: 'Original model reply',
    purpose: 'answer',
    instruction: 'Original instruction',
    status: 'running',
    contextRefs: [],
    createdAt: 2,
  };
  const persistedSuccessor: OrchestratorRun = {
    id: 'orchestrator-terminal-successor',
    requestRefId: requestRef.id,
    taskRef: request.taskRef,
    userInstruction: request.content,
    status: 'running',
    contextRefs: [],
    subAgentRunIds: [],
    createdAt: 3,
  };
  const runObjects = new Map<string, OrchestratorRun | SubAgentRun>([
    [predecessor.id, predecessor],
    [oldSubAgent.id, oldSubAgent],
    [persistedSuccessor.id, persistedSuccessor],
  ]);
  const getOrchestratorRun = vi.fn((id: string) => {
    const value = runObjects.get(id);
    return value !== undefined && 'subAgentRunIds' in value ? value : undefined;
  });
  const getSubAgentRun = vi.fn((id: string) => {
    const value = runObjects.get(id);
    return value !== undefined && 'orchestratorRunId' in value ? value : undefined;
  });
  const isCancelled = vi.fn(
    (run: OrchestratorRun | SubAgentRun | undefined) =>
      failure === 'pre_consume' && run === predecessor,
  );
  const cancellationAuthority = new PromptRunShadowModeRunCancellationAuthority(
    { getOrchestratorRun, getSubAgentRun, isCancelled },
    256,
    30_000,
    () => now,
  );
  const cancellationIssue = vi
    .spyOn(cancellationAuthority, 'issue')
    .mockImplementation(inputValue => {
      order.push('issue');
      return PromptRunShadowModeRunCancellationAuthority.prototype.issue.call(
        cancellationAuthority,
        inputValue,
      );
    });

  const seedAuthority = new InMemoryPromptRunShadowModeBindingSeedAuthority();
  const bindingRegistry = new InMemoryPromptRunShadowModeBindingRegistry({
    now: () => now,
    seedClaimant: seedAuthority,
  });
  const reservationChallenge = vi
    .spyOn(bindingRegistry, 'challenge')
    .mockImplementation(inputValue => {
      order.push('reservation challenge');
      return InMemoryPromptRunShadowModeBindingRegistry.prototype.challenge.call(
        bindingRegistry,
        inputValue,
      );
    });
  const registryConsume = vi.spyOn(bindingRegistry, 'consume').mockImplementation(inputValue => {
    order.push('registry consume');
    return InMemoryPromptRunShadowModeBindingRegistry.prototype.consume.call(
      bindingRegistry,
      inputValue,
    );
  });
  const registryCancel = vi.spyOn(bindingRegistry, 'cancel');
  const registryAttemptCancel = vi.spyOn(
    bindingRegistry as unknown as {
      cancelAttempt(bindingId: string, epoch: number, orchestratorRunId: string): void;
    },
    'cancelAttempt',
  );
  const registryAttach = vi.spyOn(bindingRegistry, 'attach');
  const lifetimeOwner = new PromptRunShadowModeBindingLifetimeOwner(
    bindingRegistry,
    256,
    () => now,
    bindingRegistry,
  );
  const stageOpeningSeed = vi.spyOn(lifetimeOwner, 'stageOpeningSeed');
  const createCandidate = vi.spyOn(lifetimeOwner, 'createCandidate');
  const attach = vi.spyOn(lifetimeOwner, 'attach');
  const discard = vi.spyOn(lifetimeOwner, 'discard');
  expect(
    lifetimeOwner.stageOpeningSeed({
      requestRefId: requestRef.id,
      taskRefId: request.taskRef.id,
      seedReceipt: seedAuthority.issue(bindingSeed()),
    }).status,
  ).toBe('completed');
  const candidate = lifetimeOwner.createCandidate({
    requestRefId: requestRef.id,
    taskRefId: request.taskRef.id,
    claimedPrincipal: {
      connectionId: connection.id,
      claimedTeamId: request.teamId,
      claimedUserId: request.userId,
    },
    expiresAt: 1_000,
  });
  if (candidate.status !== 'completed') throw new Error('expected real candidate');
  const attached = lifetimeOwner.attach({
    candidate: candidate.value,
    persistedOrchestratorRunId: predecessor.id,
  });
  if (attached.status !== 'completed') throw new Error('expected real attachment');
  const predecessorAttempt = attached.value.attemptCancellation;
  const bindingHandle = registryAttach.mock.calls[0]?.[0].handle;

  const preparedAuthority = new InMemoryPromptRunShadowModePreparedSuccessorAuthority();
  const preparedOwner = new PromptRunShadowModePreparedSuccessorOwner(preparedAuthority);
  const freshAuthority = new InMemoryPromptRunShadowModeFreshDerivationAuthority();
  const runtimeTransition = {
    conduct: vi.fn(runtimeInput => ({
      priorMode: runtimeInput.priorMode,
      requestedMode: runtimeInput.requestedMode,
      effectiveMode: runtimeInput.requestedMode,
      decision: 'allow' as const,
      reason: runtimeInput.reason,
      policyVersion: runtimeInput.policyVersion,
      sessionState: runtimeInput.sessionState,
      capabilityDecision: runtimeInput.capabilityDecision,
      budget: runtimeInput.budget,
      checks: runtimeInput.checks,
      evidenceRefs: runtimeInput.evidenceRefs,
      zeroGrant: true as const,
      hardSafety: 'preserved' as const,
      finalEdgeEnforcement: 'required' as const,
    })),
  };
  const transitionAuthorizer = new PromptRunShadowModeTransitionAuthorizer(
    runtimeTransition,
    freshAuthority,
    cancellationAuthority,
    bindingRegistry,
  );
  const authorize = vi.spyOn(transitionAuthorizer, 'authorize').mockImplementation(inputValue => {
    order.push('authorize');
    return PromptRunShadowModeTransitionAuthorizer.prototype.authorize.call(
      transitionAuthorizer,
      inputValue,
    );
  });
  const continuationTransfer = new PromptRunShadowModeContinuationTransferCoordinator(
    lifetimeOwner,
    preparedOwner,
    cancellationAuthority,
    transitionAuthorizer,
    256,
    60_000,
    () => now,
  );
  const command = continuationCommand({ predecessor, subAgent: oldSubAgent });
  expect(continuationTransfer.reserve({ command, connectionId: connection.id })).toEqual({
    status: 'completed',
    value: undefined,
  });
  const ready = continuationTransfer.prepareReady({
    command,
    request,
    connectionId: connection.id,
  });
  if (ready.lane !== 'reserved') throw new Error('expected real reserved carrier');

  stageOpeningSeed.mockClear();
  createCandidate.mockClear();
  attach.mockClear();
  discard.mockClear();
  registryCancel.mockClear();
  order.length = 0;

  let freshDerivation: PromptRunShadowModeFreshContinuationDerivation | undefined;
  const continuationReadiness = {
    deriveForContinuation: vi.fn((preparedReceipt, expectedCorrelation) =>
      preparedAuthority.claim(preparedReceipt, material => {
        expect(material.correlation).toEqual(expectedCorrelation);
        const receipt = freshAuthority.issue({
          generation: material.generation,
          successorSeed: bindingSeed(),
          workspace: { status: 'unavailable' },
          reason: 'automatic_unprivileged',
          correlation: material.correlation,
          evidenceRefs: ['purpose:single_task'],
        });
        freshDerivation = Object.freeze({ receipt, generation: material.generation });
        return freshDerivation;
      }),
    ),
  };

  const runtimeComposition = createChatGatewayRuntimeExecutionPreparationUseCases();
  const runtimeRouteSession = runtimeComposition.openRuntimeRouteSession.open();
  const closeRuntimeRouteSession = {
    close: vi.fn((session: RuntimeRouteSession) =>
      runtimeComposition.closeRuntimeRouteSession.close(session),
    ),
  };
  const cancellationSessions = new InMemoryPromptRunCancellationSessionRegistry(
    closeRuntimeRouteSession,
  );
  const realRegister = cancellationSessions.register.bind(cancellationSessions);
  const register = vi.spyOn(cancellationSessions, 'register').mockImplementation(inputValue => {
    order.push('cancellation register');
    if (failure === 'registration') throw new Error('registration failed');
    return realRegister(inputValue);
  });
  const startCompletion = deferredCompletion();
  const start = vi.fn(async () => {
    order.push('start');
    if (input.holdStart) await startCompletion.promise;
  });
  const failureResponse = { publish: vi.fn() };
  const routeExecutionPreparation = vi.fn(() => ({
    prepare: vi.fn(async () => ({
      orchestratorRun: persistedSuccessor,
      promptRoute: promptRoute('model_reply'),
      routeExecutionHandoff: normalRouteExecutionHandoff(runtimeRouteSession),
    })),
  }));
  const opening = {
    workspacePath: '/workspace/project',
    workspaceWriteAccess: {
      hasWriteAccess: false,
      workspacePath: '/workspace/project',
      source: 'unavailable' as const,
      evidenceRefs: [],
    },
    requestRef,
    routedPrompt: routedPrompt(),
    routeWorkflowExpectation,
  };
  const ordinaryOpening = { prepare: vi.fn(async () => opening) };
  const reservedOpening = { prepare: vi.fn(async () => opening) };
  const collaborators = {
    tracePublisher: { traceEvent: vi.fn() },
    closeRuntimeRouteSession,
    cancellationSessions,
    shadowBindingLifetime: lifetimeOwner,
    continuationTransfer,
    continuationReadiness,
    openingReadiness: ordinaryOpening,
    reservedOpeningReadiness: reservedOpening,
    routeCollaborationReadiness: {
      readiness: vi.fn(async () =>
        PromptRunRouteCollaborationAvailability.from({
          runtimeRouteSession,
          routedPrompt: routedPrompt(),
          routeWorkflowExpectation,
        }),
      ),
    },
    routeExecutionPreparation,
    preparedRouteExecution: { start },
    failureResponse,
    qualitySnapshot: vi.fn(() => undefined),
  } satisfies PromptRunSubmissionWorkflowCollaborators;

  return {
    request,
    connection,
    predecessor,
    oldSubAgent,
    persistedSuccessor,
    predecessorAttempt,
    carrier: ready.carrier as PromptRunShadowModeReservedSubmissionCarrier,
    order,
    cancellationAuthority,
    cancellationIssue,
    getOrchestratorRun,
    getSubAgentRun,
    isCancelled,
    bindingRegistry,
    lifetimeOwner,
    reservationChallenge,
    registryConsume,
    registryCancel,
    registryAttemptCancel,
    bindingHandle,
    stageOpeningSeed,
    createCandidate,
    attach,
    discard,
    authorize,
    continuationReadiness,
    freshDerivation: () => freshDerivation,
    runtimeRouteSession,
    closeRuntimeRouteSession,
    cancellationSessions,
    register,
    start,
    startCompletion,
    failureResponse,
    routeExecutionPreparation,
    ordinaryOpening,
    reservedOpening,
    workflow: PromptRunSubmissionWorkflow.compose(collaborators),
  };
}

function expectNoOrdinaryBindingEdges(context: ReturnType<typeof reservedTransferHarness>): void {
  expect(context.ordinaryOpening.prepare).not.toHaveBeenCalled();
  expect(context.stageOpeningSeed).not.toHaveBeenCalled();
  expect(context.createCandidate).not.toHaveBeenCalled();
  expect(context.attach).not.toHaveBeenCalled();
  expect(context.discard).not.toHaveBeenCalled();
}

describe('composition-owned prompt-run terminal lifetime', () => {
  it('connects an issued seed through actual attachment, attempt settlement, and terminal close', async () => {
    const runtimeComposition = createChatGatewayRuntimeExecutionPreparationUseCases();
    const issuedSession = runtimeComposition.openRuntimeRouteSession.open();
    const closeRuntimeRouteSession = {
      close: vi.fn((session: RuntimeRouteSession) =>
        runtimeComposition.closeRuntimeRouteSession.close(session),
      ),
    };
    const execution = preparedRouteExecution({
      answerModel: vi.fn(async () => undefined),
    });
    const context = submissionCollaborators({
      runtimeRouteSession: issuedSession,
      closeRuntimeRouteSession,
      preparedRouteExecution: execution,
      promptRoute: promptRoute('model_reply'),
      routeExecutionHandoff: normalRouteExecutionHandoff(issuedSession),
      traceEvent: vi.fn(),
    });
    const seedAuthority = new InMemoryPromptRunShadowModeBindingSeedAuthority();
    const bindingRegistry = new InMemoryPromptRunShadowModeBindingRegistry({
      now: () => 100,
      seedClaimant: seedAuthority,
    });
    const lifetimeOwner = new PromptRunShadowModeBindingLifetimeOwner(
      bindingRegistry,
      256,
      () => 100,
    );
    const attach = vi.spyOn(bindingRegistry, 'attach');
    const terminal = vi.spyOn(bindingRegistry, 'terminal');
    const register = vi.spyOn(context.cancellationSessions, 'register');
    expect(
      lifetimeOwner.stageOpeningSeed({
        requestRefId: requestRef.id,
        taskRefId: submissionRequest().taskRef.id,
        seedReceipt: seedAuthority.issue(bindingSeed()),
      }).status,
    ).toBe('completed');

    await PromptRunSubmissionWorkflow.compose({
      ...context.collaborators,
      shadowBindingLifetime: lifetimeOwner,
    }).send(client(), submissionRequest());

    expect(attach).toHaveBeenCalledWith(
      expect.objectContaining({
        orchestratorRunId: orchestratorRun.id,
      }),
    );
    expect(register).toHaveBeenCalledWith(
      expect.objectContaining({
        orchestratorRunId: orchestratorRun.id,
        runtimeRouteSession: issuedSession,
        attemptCancellation: expect.any(Object),
      }),
    );
    expect(context.cancellationSessions.activeRecordCount()).toBe(0);
    expect(closeRuntimeRouteSession.close).toHaveBeenCalledOnce();
    const runs = new RunRegistryService(
      {
        getOrchestratorRun: vi.fn(() => orchestratorRun),
        saveOrchestratorRun: vi.fn(),
        tracesFor: vi.fn(() => []),
        latestTrace: vi.fn(),
      } as never,
      { orchestratorRunUpdated: vi.fn() } as never,
      { updateRunStatus: vi.fn(), appendAssistantMessage: vi.fn() } as never,
      { recordOrchestratorObservation: vi.fn() } as never,
      lifetimeOwner,
    );
    runs.updateOrchestratorRun(client(), orchestratorRun, {
      status: 'completed',
      completedAt: 200,
    });
    expect(terminal).toHaveBeenCalledOnce();
    expect(lifetimeOwner.terminal({ orchestratorRunId: orchestratorRun.id })).toEqual({
      status: 'completed',
      value: { disposition: 'already_absent' },
    });
  });

  it.each([
    ['model', 'model_reply', 'answerModel'],
    ['status', 'status_report', 'answerStatus'],
    ['workspace', 'workspace_edit_approval', 'prepareWorkspaceEditApproval'],
  ] as const)(
    'carries the exact issued session through the normal %s branch until return',
    async (_label, routeKind, answererName) => {
      const composition = createChatGatewayRuntimeExecutionPreparationUseCases();
      const issuedSession = composition.openRuntimeRouteSession.open();
      const completion = deferredCompletion();
      let receivedInput: { readonly runtimeRouteSession?: RuntimeRouteSession } | undefined;
      const answerer = vi.fn(async (value: never) => {
        receivedInput = value;
        await completion.promise;
      });
      const answerers = {
        answerModel: answerer,
        answerStatus: answerer,
        prepareWorkspaceEditApproval: answerer,
      };
      const execution = preparedRouteExecution(answerers);
      const closeRuntimeRouteSession = {
        close: vi.fn((session: RuntimeRouteSession) =>
          composition.closeRuntimeRouteSession.close(session),
        ),
      };
      const context = submissionCollaborators({
        runtimeRouteSession: issuedSession,
        closeRuntimeRouteSession,
        preparedRouteExecution: execution,
        promptRoute: promptRoute(routeKind),
        routeExecutionHandoff: normalRouteExecutionHandoff(issuedSession),
        traceEvent: vi.fn(),
      });

      const sending = PromptRunSubmissionWorkflow.compose(context.collaborators).send(
        client(),
        submissionRequest(),
      );
      await vi.waitFor(() => expect(answerers[answererName]).toHaveBeenCalledTimes(1));

      const preparationInput = context.routePreparationInputs[0] as {
        readonly routeCollaboration: { readonly runtimeRouteSession: RuntimeRouteSession };
      };
      expect(preparationInput.routeCollaboration.runtimeRouteSession).toBe(issuedSession);
      expect(receivedInput?.runtimeRouteSession).toBe(issuedSession);
      expect(closeRuntimeRouteSession.close).not.toHaveBeenCalled();

      completion.resolve();
      await sending;

      expect(closeRuntimeRouteSession.close).toHaveBeenCalledTimes(1);
      expect(closeRuntimeRouteSession.close).toHaveBeenCalledWith(issuedSession);
      expect(() => bindFullExecution(composition, issuedSession)).toThrow();
    },
  );

  it('publishes a real pre-execution interruption before the submission finally closes the issued session', async () => {
    const composition = createChatGatewayRuntimeExecutionPreparationUseCases();
    const issuedSession = composition.openRuntimeRouteSession.open();
    const connection = client();
    const order: string[] = [];
    const outwardMaterial: unknown[] = [];
    let closeCount = 0;
    const runs = {
      updateSubAgentRun: vi.fn((...args: unknown[]) => {
        outwardMaterial.push(args);
        return subAgentRun;
      }),
      emitRunTrace: vi.fn((...args: unknown[]) => {
        outwardMaterial.push(args);
      }),
      updateOrchestratorRun: vi.fn((...args: unknown[]) => {
        outwardMaterial.push(args);
        return orchestratorRun;
      }),
    };
    const clientPublisher = {
      replyDelta: vi.fn((...args: unknown[]) => {
        order.push('reply_delta');
        outwardMaterial.push(args);
      }),
      replyCompleted: vi.fn((...args: unknown[]) => {
        expect(closeCount).toBe(0);
        order.push('reply_completed');
        outwardMaterial.push(args);
      }),
    };
    const blockStep = PromptRunPreExecutionBlock.lowConfidenceStep({
      confidence: {
        score: 0.2,
        threshold: 0.9,
        decision: 'stop',
        missingContext: ['workspace target'],
        risks: ['insufficient context'],
      },
      lowConfidenceAction: 'stop',
    });
    if (blockStep.kind !== 'block') throw new Error('expected a real pre-execution block');
    const runtimePreparation = {
      prepare: vi.fn((input: { readonly runtimeRouteSession: RuntimeRouteSession }) => {
        expect(input.runtimeRouteSession).toBe(issuedSession);
        return {
          manifest: {},
          assemblyPlan: {},
          preExecutionBlock: blockStep.block,
        } as never;
      }),
    };
    const answerGeneration = { generate: vi.fn(async () => undefined) };
    const interruptionResponse = PromptRunPreExecutionInterruptionResponse.from({
      client: connection,
      runNegotiationSession: {} as never,
      negotiations: {} as never,
      runs: runs as never,
      clientPublisher: clientPublisher as never,
    });
    const modelResponse = ModelReplyResponse.from({
      client: connection,
      negotiations: {} as never,
      runs: runs as never,
      clientPublisher: clientPublisher as never,
      agentRuntimeDriverFactory: {} as never,
      prepareRuntimeExecution: {} as never,
      prepareDynamicWorkflowExecution: {} as never,
      prepareCompanionAgentTurn: {} as never,
      runNegotiationSession: {} as never,
      useUnifiedRuntimeDriver: true,
      evaluateSufficiency: {} as never,
      generateAgentReply: {} as never,
      runOpening: { open: vi.fn(() => subAgentRun) },
      routeControlNegotiation: { open: vi.fn() },
      runtimePreparation: runtimePreparation as never,
      preExecutionInterruptionResponse: interruptionResponse,
      answerGeneration,
    });
    let receivedSignal: AbortSignal | undefined;
    const answerModel = vi.fn(
      async (input: {
        readonly runtimeRouteSession: RuntimeRouteSession;
        readonly cancellationSignal?: AbortSignal;
      }) => {
        expect(input.runtimeRouteSession).toBe(issuedSession);
        receivedSignal = input.cancellationSignal;
        await modelResponse.answer(input as never);
      },
    );
    const execution = preparedRouteExecution({ answerModel: answerModel as never });
    const closeRuntimeRouteSession = {
      close: vi.fn((session: RuntimeRouteSession) => {
        closeCount += 1;
        order.push('close');
        composition.closeRuntimeRouteSession.close(session);
      }),
    };
    const traceEvent = vi.fn((...args: unknown[]) => {
      outwardMaterial.push(args);
    });
    const routeExecutionHandoff = {
      modelReply: () => ({
        requestRef,
        taskRef: submissionRequest().taskRef,
        orchestratorRun,
        primaryFlowId: 'flow-terminal-lifetime',
        content: requestRef.excerpt,
        history: [],
        contextRefs: [],
        promptRunLookup: {} as never,
        toolPolicy: {} as never,
        runtimeSandbox: {} as never,
        runtimeClaim: {} as never,
        teamSettings: {} as never,
        routeControl: {} as never,
        runtimeRouteSession: issuedSession,
      }),
      statusReport: () => ({}),
      workspaceEditApproval: () => ({}),
    };
    const context = submissionCollaborators({
      runtimeRouteSession: issuedSession,
      closeRuntimeRouteSession,
      preparedRouteExecution: execution,
      promptRoute: promptRoute('model_reply'),
      routeExecutionHandoff,
      traceEvent,
    });

    await PromptRunSubmissionWorkflow.compose(context.collaborators).send(
      connection,
      submissionRequest(),
    );

    const preparationInput = context.routePreparationInputs[0] as {
      readonly routeCollaboration: { readonly runtimeRouteSession: RuntimeRouteSession };
    };
    expect(preparationInput.routeCollaboration.runtimeRouteSession).toBe(issuedSession);
    expect(answerModel).toHaveBeenCalledTimes(1);
    expect(runtimePreparation.prepare).toHaveBeenCalledTimes(1);
    expect(answerGeneration.generate).not.toHaveBeenCalled();
    expect(runs.updateSubAgentRun).toHaveBeenCalledTimes(1);
    expect(runs.emitRunTrace).toHaveBeenCalledTimes(1);
    expect(runs.updateOrchestratorRun).toHaveBeenCalledTimes(1);
    expect(clientPublisher.replyDelta).toHaveBeenCalled();
    expect(clientPublisher.replyCompleted).toHaveBeenCalledTimes(1);
    expect(order.at(-1)).toBe('close');
    expect(order.indexOf('reply_completed')).toBeLessThan(order.indexOf('close'));
    expect(closeRuntimeRouteSession.close).toHaveBeenCalledTimes(1);
    expect(closeRuntimeRouteSession.close).toHaveBeenCalledWith(issuedSession);
    expect(context.cancellationSessions.activeRecordCount()).toBe(0);
    expect(receivedSignal).toBeInstanceOf(AbortSignal);
    expect(receivedSignal?.aborted).toBe(true);
    expect(outwardMaterial.some(value => containsIdentity(value, issuedSession))).toBe(false);
    expect(outwardMaterial.some(value => containsIdentity(value, receivedSignal!))).toBe(false);
    const projectedText = JSON.stringify(outwardMaterial);
    expect(projectedText).not.toContain('runtimeRouteSession');
    expect(projectedText).not.toContain('cancellationSignal');
    expect(context.collaborators.failureResponse.publish).not.toHaveBeenCalled();
    expect(() => bindFullExecution(composition, issuedSession)).toThrow();
  });
});

describe('composition-owned reserved continuation transfer lifetime', () => {
  it('moves one real allocation from the exact predecessor to the persisted successor before execution', async () => {
    const context = reservedTransferHarness({ holdStart: true });

    const sending = context.workflow.sendReservedContinuation(
      context.connection,
      context.request,
      context.carrier,
    );
    await vi.waitFor(() => expect(context.start).toHaveBeenCalledOnce());

    expect(context.order).toEqual([
      'issue',
      'reservation challenge',
      'authorize',
      'registry consume',
      'cancellation register',
      'start',
    ]);
    const issued = context.cancellationIssue.mock.calls[0]?.[0];
    expect(issued?.persistedSuccessor).toBe(context.persistedSuccessor);
    expect(issued?.generation).toBe(context.freshDerivation()?.generation);
    expect(issued?.correlation.originalOrchestratorRunId).toBe(context.predecessor.id);
    expect(issued?.correlation.subAgentRunId).toBe(context.oldSubAgent.id);
    expect(
      context.getOrchestratorRun.mock.calls.some(
        ([id], index) =>
          id === context.predecessor.id &&
          context.getOrchestratorRun.mock.results[index]?.value === context.predecessor,
      ),
    ).toBe(true);
    expect(
      context.getSubAgentRun.mock.calls.some(
        ([id], index) =>
          id === context.oldSubAgent.id &&
          context.getSubAgentRun.mock.results[index]?.value === context.oldSubAgent,
      ),
    ).toBe(true);
    expect(
      context.getOrchestratorRun.mock.calls.some(
        ([id], index) =>
          id === context.persistedSuccessor.id &&
          context.getOrchestratorRun.mock.results[index]?.value === context.persistedSuccessor,
      ),
    ).toBe(true);
    expect(context.isCancelled.mock.calls.some(([run]) => run === context.predecessor)).toBe(true);
    expect(context.isCancelled.mock.calls.some(([run]) => run === context.oldSubAgent)).toBe(true);
    expect(context.isCancelled.mock.calls.some(([run]) => run === context.persistedSuccessor)).toBe(
      true,
    );

    const reservationInput = context.reservationChallenge.mock.calls[0]?.[0];
    const consumeInput = context.registryConsume.mock.calls[0]?.[0];
    expect(consumeInput?.handle).toBe(context.bindingHandle);
    expect(consumeInput?.handle).toBe(reservationInput?.handle);
    expect(consumeInput?.originalOrchestratorRunId).toBe(context.predecessor.id);
    expect(consumeInput?.subAgentRunId).toBe(context.oldSubAgent.id);
    expect(consumeInput?.successorOrchestratorRunId).toBe(context.persistedSuccessor.id);
    expect(context.cancellationSessions.activeRecordCount()).toBe(1);
    expect(context.register.mock.calls[0]?.[0].attemptCancellation).toBeDefined();
    expect(context.lifetimeOwner.terminal({ orchestratorRunId: context.predecessor.id })).toEqual({
      status: 'completed',
      value: { disposition: 'already_absent' },
    });

    context.predecessorAttempt.cancelAttempt();
    expect(context.registryAttemptCancel).toHaveBeenCalledOnce();
    expect(context.registryAttemptCancel.mock.calls[0]?.[2]).toBe(context.predecessor.id);
    expect(context.registryCancel).not.toHaveBeenCalled();
    context.cancellationSessions.cancel(context.persistedSuccessor.id);
    expect(context.registryAttemptCancel).toHaveBeenCalledTimes(2);
    expect(context.registryAttemptCancel.mock.calls[1]?.[2]).toBe(context.persistedSuccessor.id);
    expect(context.registryCancel).not.toHaveBeenCalled();
    expect(context.cancellationSessions.activeRecordCount()).toBe(0);
    expect(
      context.lifetimeOwner.terminal({ orchestratorRunId: context.persistedSuccessor.id }),
    ).toEqual({ status: 'completed', value: { disposition: 'already_absent' } });
    expect(context.closeRuntimeRouteSession.close).toHaveBeenCalledOnce();

    context.startCompletion.resolve();
    await expect(sending).resolves.toBeUndefined();
    expect(context.failureResponse.publish).not.toHaveBeenCalled();
    expectNoOrdinaryBindingEdges(context);
  });

  it('keeps the effective reserved execution path when exact cancellation state rejects before consume', async () => {
    const context = reservedTransferHarness({ failure: 'pre_consume' });

    await expect(
      context.workflow.sendReservedContinuation(
        context.connection,
        context.request,
        context.carrier,
      ),
    ).resolves.toBeUndefined();

    expect(context.order).toEqual(['issue', 'cancellation register', 'start']);
    expect(context.cancellationIssue).toHaveBeenCalledOnce();
    expect(context.reservationChallenge).not.toHaveBeenCalled();
    expect(context.authorize).not.toHaveBeenCalled();
    expect(context.registryConsume).not.toHaveBeenCalled();
    expect(context.register).toHaveBeenCalledOnce();
    expect(context.register.mock.calls[0]?.[0]).not.toHaveProperty('attemptCancellation');
    expect(context.start).toHaveBeenCalledOnce();
    expect(context.failureResponse.publish).not.toHaveBeenCalled();
    expect(context.closeRuntimeRouteSession.close).toHaveBeenCalledOnce();
    expect(context.cancellationSessions.activeRecordCount()).toBe(0);
    expect(context.registryCancel).toHaveBeenCalledOnce();
    expect(context.lifetimeOwner.terminal({ orchestratorRunId: context.predecessor.id })).toEqual({
      status: 'completed',
      value: { disposition: 'already_absent' },
    });
    expectNoOrdinaryBindingEdges(context);
  });

  it('cancels the transferred successor exactly once when registration fails without reviving its predecessor', async () => {
    const context = reservedTransferHarness({ failure: 'registration' });

    await expect(
      context.workflow.sendReservedContinuation(
        context.connection,
        context.request,
        context.carrier,
      ),
    ).resolves.toBeUndefined();

    expect(context.order).toEqual([
      'issue',
      'reservation challenge',
      'authorize',
      'registry consume',
      'cancellation register',
    ]);
    expect(context.registryConsume).toHaveBeenCalledOnce();
    expect(context.register).toHaveBeenCalledOnce();
    expect(context.start).not.toHaveBeenCalled();
    expect(context.failureResponse.publish).toHaveBeenCalledOnce();
    expect(context.cancellationSessions.activeRecordCount()).toBe(0);
    const consumeInput = context.registryConsume.mock.calls[0]?.[0];
    expect(consumeInput?.handle).toBe(context.bindingHandle);
    expect(context.registryAttemptCancel).toHaveBeenCalledOnce();
    expect(context.registryAttemptCancel.mock.calls[0]?.[2]).toBe(context.persistedSuccessor.id);
    expect(context.registryCancel).not.toHaveBeenCalled();
    expect(context.lifetimeOwner.terminal({ orchestratorRunId: context.predecessor.id })).toEqual({
      status: 'completed',
      value: { disposition: 'already_absent' },
    });
    expect(
      context.lifetimeOwner.terminal({ orchestratorRunId: context.persistedSuccessor.id }),
    ).toEqual({ status: 'completed', value: { disposition: 'already_absent' } });
    context.predecessorAttempt.cancelAttempt();
    expect(context.registryAttemptCancel).toHaveBeenCalledTimes(2);
    expect(context.registryAttemptCancel.mock.calls[1]?.[2]).toBe(context.predecessor.id);
    expect(context.registryCancel).not.toHaveBeenCalled();
    expect(context.closeRuntimeRouteSession.close).toHaveBeenCalledOnce();
    expectNoOrdinaryBindingEdges(context);
  });
});
