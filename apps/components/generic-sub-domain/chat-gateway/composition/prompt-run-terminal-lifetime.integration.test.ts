import { describe, expect, it, vi } from 'vitest';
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
} from '../adapters/outbound/memory/in-memory-prompt-run-shadow-mode-binding-registry.js';
import type { PromptRunShadowModeBindingSeed } from '../application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import { PromptRunShadowModeBindingLifetimeOwner } from '../application/use-cases/chat-prompt/prompt-run/lifetime/prompt-run-shadow-mode-binding-lifetime-owner.js';
import { RunRegistryService } from '../application/use-cases/chat-prompt/run/run-registry.service.js';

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
