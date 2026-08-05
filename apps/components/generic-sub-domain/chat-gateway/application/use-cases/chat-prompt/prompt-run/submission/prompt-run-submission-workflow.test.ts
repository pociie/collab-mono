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
import { consumeUnifiedRuntimeTextStream } from '../../runtime-text/unified-runtime-text-stream.js';
import { RunCancellationWorkflowService } from '../../run/run-cancellation-workflow.service.js';
import type { AgentRuntimeDriverEvent } from '@collab/feature-agent-runtime/runtime-orchestration';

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
});
