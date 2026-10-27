import type { PromptRunRequestRef } from '../../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type { OrchestratorRun } from '../../../../../domain/prompt-run/index.js';
import type { RuntimeRouteSession } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { SubmitPromptRequest } from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import {
  PromptRunSubmissionWorkflow,
  type PromptRunSubmissionWorkflowCollaborators,
} from './prompt-run-submission-workflow.js';
import { PromptRunRouteCollaborationAvailability } from '../../../../../domain/prompt-run/index.js';
import type { WorkspaceWriteAccessEvidence } from '../../../../ports/outbound/workspace/workspace-write-access-resolver.js';
import { PromptRunPreparedRouteExecution } from '../prepared/prompt-run-prepared-route-execution.js';
import { PromptRunRouteAnswering } from '../route/prompt-run-route-answering.js';
import { InMemoryPromptRunCancellationSessionRegistry } from '../../../../../adapters/outbound/memory/in-memory-prompt-run-cancellation-session-registry.js';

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
    operatingShapeDecision: {
      status: 'ready' as const,
      selection: {
        status: 'resolved' as const,
        recommendedCandidate: 'communication' as const,
        alternatives: [],
        candidates: [],
        authorityEffect: 'none' as const,
      },
    },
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

describe('PromptRunSubmissionWorkflow', () => {
  it('publishes a correlated chat failure when mission context registration fails during opening', async () => {
    const openingFailure = new Error('mission context registration failed');
    const failureResponse = { publish: vi.fn() };
    const routeCollaborationReadiness = { readiness: vi.fn() };
    const collaborators = {
      openingReadiness: {
        prepare: vi.fn(async () => Promise.reject(openingFailure)),
      },
      routeCollaborationReadiness,
      failureResponse,
    } as unknown as PromptRunSubmissionWorkflowCollaborators;
    const correlatedRequest = { ...request(), requestRef: requestRef() };

    await expect(
      PromptRunSubmissionWorkflow.compose(collaborators).send(client(), correlatedRequest),
    ).resolves.toBeUndefined();

    expect(failureResponse.publish).toHaveBeenCalledWith({
      client: expect.objectContaining({ id: 'socket-1' }),
      error: openingFailure,
      requestRef: requestRef(),
      taskRef: correlatedRequest.taskRef,
    });
    expect(routeCollaborationReadiness.readiness).not.toHaveBeenCalled();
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
    const collaborators = {
      tracePublisher: {
        traceEvent: vi.fn(() => {
          throw new Error('trace failed');
        }),
      },
      closeRuntimeRouteSession: session.closeRuntimeRouteSession,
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
  });

  it('stops before route execution when route collaboration is unavailable', async () => {
    const routeExecutionPreparation = vi.fn();
    const preparedRouteExecution = {
      start: vi.fn(),
    };
    const routeTracePublisher = tracePublisher();
    const workspaceWriteAccess = workspaceWriteAccessEvidence();
    const collaborators = {
      tracePublisher: routeTracePublisher,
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
  });

  it('publishes a stable failure before route or model preparation when operating shape is unresolved', async () => {
    const workspaceWriteAccess = workspaceWriteAccessEvidence();
    const routeCollaborationReadiness = { readiness: vi.fn() };
    const routeExecutionPreparation = vi.fn();
    const preparedRouteExecution = { start: vi.fn() };
    const failureResponse = { publish: vi.fn() };
    const collaborators = {
      tracePublisher: tracePublisher(),
      openingReadiness: {
        prepare: vi.fn(async () => ({
          ...openingSnapshot(workspaceWriteAccess),
          operatingShapeDecision: {
            status: 'require_context' as const,
            reason: 'operating_shape_unresolved' as const,
            selection: {
              status: 'unresolved' as const,
              unresolvedOutcome: 'require_context' as const,
              missingContextKinds: ['output_contract'],
              candidates: [],
              authorityEffect: 'none' as const,
            },
          },
        })),
      },
      routeCollaborationReadiness,
      routeExecutionPreparation,
      preparedRouteExecution,
      failureResponse,
      qualitySnapshot: vi.fn(() => undefined),
    } as unknown as PromptRunSubmissionWorkflowCollaborators;

    await PromptRunSubmissionWorkflow.compose(collaborators).send(client(), request());

    expect(failureResponse.publish).toHaveBeenCalledWith(
      expect.objectContaining({
        error: expect.objectContaining({
          name: 'PromptRunOperatingShapeReadinessError',
          reason: 'operating_shape_unresolved',
        }),
        requestRef: requestRef(),
      }),
    );
    expect(routeCollaborationReadiness.readiness).not.toHaveBeenCalled();
    expect(routeExecutionPreparation).not.toHaveBeenCalled();
    expect(preparedRouteExecution.start).not.toHaveBeenCalled();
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
});
