import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  RuntimeManifestSnapshot,
} from '../../../../domain/prompt-run/index.js';
import type {
  WorkspaceEditPlan,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditApprovalRequestReadiness,
} from './workspace-edit-approval-request-readiness.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'Edit files',
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'Edit files',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: ['sub-1'],
  createdAt: 1,
};

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Workspace edit',
  purpose: 'plan edit',
  instruction: 'Edit files',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

const plan: WorkspaceEditPlan = {
  summary: 'README 수정',
  files: [{
    path: 'README.md',
    action: 'update',
    content: '# Updated',
  }],
};

const manifest: RuntimeManifestSnapshot = {
  id: 'manifest-1',
  runId: 'sub-1',
  skills: [],
  mcps: [],
  initScripts: [],
};

describe('WorkspaceEditApprovalRequestReadiness', () => {
  it('prepares the approval request payload from workspace edit approval context', () => {
    const approvalRequest = WorkspaceEditApprovalRequestReadiness.from({
      orchestratorRun,
      subAgentRun,
      requestRef,
      plan,
      manifest,
      handoffPackageIds: ['handoff-1'],
      contextRefs: [
        { kind: 'workspace_file', path: 'README.md', name: 'README.md' },
        { kind: 'mission_doc', id: 'mission-1', label: 'Mission' },
      ],
      toolPolicy: {
        executionProfile: 'guided',
        webSearch: 'disabled',
        browserFetch: 'disabled',
        fileRead: 'workspaceOnly',
        shellCommand: 'disabled',
        workspaceEdit: 'proposalOnly',
        providerNativeTools: 'disabled',
      },
      routeExecutionAuthority: {
        authority: 'approval_before_write',
        requiresWorkspaceApproval: true,
        requiresHumanDecision: true,
        expectedArtifacts: [],
        requiredCapabilities: ['agent.writer'],
        missingContextKinds: [],
        coordinationSurfaceIds: ['permission'],
        reasons: ['route requires write approval'],
      },
      consensus: {
        decision: 'proceed',
        agreementScore: 1,
        quorumStatus: 'met',
        dissentCount: 0,
        unresolvedRisks: [],
        recommendations: [],
      },
      gate: {
        action: 'proceed_with_approval',
        requiresApproval: true,
        shouldStop: false,
        shouldRequestContext: false,
        summary: '승인 필요',
      },
    }).approvalRequest();

    expect(approvalRequest).toMatchObject({
      orchestratorRun,
      subAgentRun,
      requestRef,
      plan,
      manifest,
      handoffPackageIds: ['handoff-1'],
      contextRefCount: 2,
      routeExecutionAuthority: {
        authority: 'approval_before_write',
      },
      consensus: {
        decision: 'proceed',
      },
      gateSummary: '승인 필요',
    });
  });
});
