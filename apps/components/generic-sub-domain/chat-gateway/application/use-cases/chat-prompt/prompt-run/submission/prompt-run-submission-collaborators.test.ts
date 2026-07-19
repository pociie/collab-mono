import { describe, expect, it, vi } from 'vitest';
import {
  ContinuablePromptRequests,
} from '../context/context-evidence-continuation.js';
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
    opening: {
      workspaceRootResolver: {} as never,
      routeInstructionRequest: {} as never,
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

    const collaborators = PromptRunSubmissionCollaborations
      .from(collaboratorsInput({
        approvals: { pendingApprovals } as never,
        runs: { statusSnapshot } as never,
      }))
      .collaborators(new ContinuablePromptRequests());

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
});
