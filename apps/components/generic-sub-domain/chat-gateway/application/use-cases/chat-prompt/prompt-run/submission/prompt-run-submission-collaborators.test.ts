import { describe, expect, it, vi } from 'vitest';
import { ContinuablePromptRequests } from '../context/context-evidence-continuation.js';
import {
  PromptRunPresence,
  PromptRunQualityView,
  PromptRunSubmissionCollaborations,
  type PromptRunSubmissionCollaborationInput,
} from './prompt-run-submission-collaborators.js';

function collaboratorsInput(input?: {
  readonly approvals?: Partial<PromptRunSubmissionCollaborationInput['quality']['approvals']>;
  readonly runs?: Partial<PromptRunSubmissionCollaborationInput['routeExecution']['runs']>;
}): PromptRunSubmissionCollaborationInput {
  const approvals = {
    pendingApprovals: vi.fn(() => []),
    ...input?.approvals,
  } as never;
  const runs = {
    statusSnapshot: vi.fn(() => ({ quality: undefined })),
    hasOrchestratorRun: vi.fn(() => false),
    hasSubAgentRun: vi.fn(() => false),
    ...input?.runs,
  } as never;
  const clientPublisher = {} as never;
  const handoffReloadRequests = {} as never;

  return {
    tracePublisher: clientPublisher,
    closeRuntimeRouteSession: {} as never,
    cancellationSessions: {} as never,
    continuationTransfer: { claimForSubmission: vi.fn() } as never,
    continuationReadiness: { deriveForContinuation: vi.fn() } as never,
    opening: {
      workspaceRootResolver: {} as never,
      workspaceWriteAccessResolver: {} as never,
      routeInstructionRequest: {} as never,
      selectOperatingShape: {} as never,
      shadowModeObserver: {} as never,
    },
    route: {
      agentRuntimeProfileReader: {} as never,
      teamModelSettingsReader: {} as never,
      runtimeArtifactReader: {} as never,
      mcpDescriptorApprovalCache: {} as never,
      routingKnowledgeRetriever: {} as never,
      modelClientFactory: {} as never,
      contextReviewerFactory: {} as never,
      runtimeModelInteractions: {} as never,
      clientPublisher,
      routeInstructionRequest: {} as never,
    },
    routeExecution: {
      sessionPersistenceResolver: {} as never,
      handoffReloadRequests,
      documentReader: {} as never,
      workspaceEditApplier: {} as never,
      workspaceContextLoader: {} as never,
      runs,
      runtimeExecutionEnvironment: {} as never,
    },
    runExecution: {
      approvals: approvals as never,
      negotiations: {} as never,
      runs,
      clientPublisher,
      agentRuntimeDriverFactory: {} as never,
      handoffReloadRequests,
      prepareRuntimeExecution: {} as never,
      prepareCompanionAgentTurn: {} as never,
      prepareDynamicWorkflowExecution: {} as never,
      mergeDynamicWorkflowConsensus: {} as never,
      runNegotiationSession: {} as never,
    },
    failure: {
      runs,
      clientPublisher,
    },
    quality: {
      approvals,
      runs,
    },
  };
}

describe('PromptRunSubmissionCollaborations', () => {
  it('projects the current run quality snapshot with pending approvals', () => {
    const pendingApproval = { id: 'approval-1' };
    const quality = { score: 0.91 };
    const pendingApprovals = vi.fn(() => [pendingApproval]);
    const statusSnapshot = vi.fn(() => ({ quality }));

    const collaborators = PromptRunSubmissionCollaborations.from(
      collaboratorsInput({
        approvals: { pendingApprovals } as never,
        runs: { statusSnapshot } as never,
      }),
    ).collaborators(new ContinuablePromptRequests());

    expect(collaborators.qualitySnapshot()).toBe(quality);
    expect(pendingApprovals).toHaveBeenCalledTimes(1);
    expect(statusSnapshot).toHaveBeenCalledWith([pendingApproval]);
  });

  it('exposes prompt run quality as a named read view', () => {
    const pendingApproval = { id: 'approval-1' };
    const quality = { score: 0.88 };
    const pendingApprovals = vi.fn(() => [pendingApproval]);
    const statusSnapshot = vi.fn(() => ({ quality }));

    const input = collaboratorsInput({
      approvals: { pendingApprovals } as never,
      runs: { statusSnapshot } as never,
    });
    const view = PromptRunQualityView.from(input.quality);

    expect(view.current()).toBe(quality);
    expect(statusSnapshot).toHaveBeenCalledWith([pendingApproval]);
  });

  it('exposes loaded run lookups as a named presence read object', () => {
    const hasOrchestratorRun = vi.fn((runId: string) => runId === 'orch-1');
    const hasSubAgentRun = vi.fn((runId: string) => runId === 'sub-1');

    const input = collaboratorsInput({
      runs: {
        hasOrchestratorRun,
        hasSubAgentRun,
      } as never,
    });
    const presence = PromptRunPresence.from(input.routeExecution);

    expect(presence.hasOrchestratorRun('orch-1')).toBe(true);
    expect(presence.hasOrchestratorRun('orch-2')).toBe(false);
    expect(presence.hasSubAgentRun('sub-1')).toBe(true);
    expect(presence.hasSubAgentRun('sub-2')).toBe(false);
  });

  it('builds ordinary and reserved openings from identical dependencies while omitting only the reserved seed stager', () => {
    const input = collaboratorsInput();
    const workspaceRootResolver = Object.freeze({ resolve: vi.fn() });
    const workspaceWriteAccessResolver = Object.freeze({ resolve: vi.fn() });
    const routeInstructionRequest = Object.freeze({ conduct: vi.fn() });
    const selectOperatingShape = Object.freeze({ conduct: vi.fn() });
    const shadowModeObserver = Object.freeze({ observe: vi.fn() });
    const stageOpeningSeed = vi.fn();
    const shadowModeOpeningSeedStager = Object.freeze({ stageOpeningSeed });
    const continuationTransfer = Object.freeze({ claimForSubmission: vi.fn() });
    const continuationReadiness = Object.freeze({ deriveForContinuation: vi.fn() });
    const continuableRequests = new ContinuablePromptRequests();

    const collaborators = PromptRunSubmissionCollaborations.from({
      ...input,
      continuationTransfer: continuationTransfer as never,
      continuationReadiness: continuationReadiness as never,
      opening: {
        workspaceRootResolver,
        workspaceWriteAccessResolver,
        routeInstructionRequest,
        selectOperatingShape,
        shadowModeObserver,
        shadowModeOpeningSeedStager,
      } as never,
    }).collaborators(continuableRequests);

    const ordinaryReadiness = Reflect.get(
      collaborators.openingReadiness as object,
      'readiness',
    ) as object;
    const reservedReadiness = Reflect.get(
      collaborators.reservedOpeningReadiness as object,
      'readiness',
    ) as object;
    const ordinaryContext = Reflect.get(ordinaryReadiness, 'context') as Record<string, unknown>;
    const reservedContext = Reflect.get(reservedReadiness, 'context') as Record<string, unknown>;

    for (const [key, dependency] of [
      ['workspaceRootResolver', workspaceRootResolver],
      ['workspaceWriteAccessResolver', workspaceWriteAccessResolver],
      ['routeInstructionRequest', routeInstructionRequest],
      ['continuableRequests', continuableRequests],
      ['shadowModeObserver', shadowModeObserver],
    ] as const) {
      expect(ordinaryContext[key]).toBe(dependency);
      expect(reservedContext[key]).toBe(dependency);
    }
    expect(ordinaryContext.shadowModeOpeningSeedStager).toBe(shadowModeOpeningSeedStager);
    expect(reservedContext.shadowModeOpeningSeedStager).not.toBe(shadowModeOpeningSeedStager);
    expect(Object.isFrozen(reservedContext.shadowModeOpeningSeedStager)).toBe(true);
    expect(collaborators.continuationTransfer).toBe(continuationTransfer);
    expect(collaborators.continuationReadiness).toBe(continuationReadiness);

    (
      reservedContext.shadowModeOpeningSeedStager as {
        stageOpeningSeed(input: unknown): void;
      }
    ).stageOpeningSeed({});
    expect(stageOpeningSeed).not.toHaveBeenCalled();
  });
});
