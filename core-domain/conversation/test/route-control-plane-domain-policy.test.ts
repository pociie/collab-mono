import { describe, expect, it } from 'vitest';
import {
  composeWorkflowControlPlane,
  ControlPlaneComposer,
} from '../domain/execution/route-control-plane.domain-policy.js';
import type {
  AgentWorkflowRouteContract,
  LlmRouteJudgement,
} from '../domain/execution/agent-workflow-route-contract.js';
import type {
  InstructionIntent,
  InstructionIntentEvidence,
  InstructionTargetType,
  InstructionWritePermission,
} from '../domain/input/instruction-intent.js';

type IntentOverrides = {
  readonly confidence?: number;
  readonly reason?: string;
  readonly targetType?: InstructionTargetType;
  readonly targetRefs?: readonly string[];
  readonly writePermission?: InstructionWritePermission;
  readonly evidence?: InstructionIntentEvidence;
};

type WorkspaceChangeOverrides = Omit<IntentOverrides, 'writePermission'> & {
  readonly writePermission?: 'granted' | 'ask_first';
};

const makeEvidence = (
  overrides: Partial<InstructionIntentEvidence> = {},
): InstructionIntentEvidence => ({
  asksForStatus: 0,
  asksForExplanation: 0,
  asksForPlan: 0,
  asksForReview: 0,
  asksForConfirmation: 0,
  asksForCancel: 0,
  asksForContext: 0,
  asksForAgentConfiguration: 0,
  asksForWorkflowManagement: 0,
  asksForFailureRecovery: 0,
  hasHighRiskAction: 0,
  authorizesWrite: 0,
  deniesWrite: 0,
  asksBeforeWrite: 0,
  hasWorkspaceTarget: 0,
  hasCodeTarget: 0,
  hasDocumentTarget: 0,
  hasUiTarget: 0,
  hasConfigTarget: 0,
  hasConcreteTarget: false,
  ...overrides,
});

const makeIntent = (overrides: IntentOverrides = {}): InstructionIntent => ({
  kind: 'reply_requested',
  confidence: overrides.confidence ?? 0.8,
  reason: overrides.reason ?? 'test intent',
  targetType: overrides.targetType ?? 'unknown',
  targetRefs: overrides.targetRefs ?? [],
  writePermission: overrides.writePermission ?? 'not_applicable',
  evidence: overrides.evidence ?? makeEvidence(),
});

const makeWorkspaceChangeIntent = (
  overrides: WorkspaceChangeOverrides = {},
): InstructionIntent => ({
  kind: 'workspace_change_requested',
  confidence: overrides.confidence ?? 0.8,
  reason: overrides.reason ?? 'test workspace change intent',
  evidence: overrides.evidence ?? makeEvidence({
    hasWorkspaceTarget: 1,
    hasConcreteTarget: true,
  }),
  writePermission: overrides.writePermission ?? 'ask_first',
  targetType: overrides.targetType ?? 'workspace',
  targetRefs: overrides.targetRefs ?? [],
});

const makeJudgement = (overrides: Partial<LlmRouteJudgement> = {}): LlmRouteJudgement => ({
  primaryIntent: 'answer',
  workflowTopology: 'direct',
  actionAuthority: 'read_only',
  complexity: 'simple',
  risk: 'low',
  needsHumanDecision: false,
  needsMoreContext: false,
  selectedAgentIds: [],
  requiredCapabilities: [],
  requiredContextKinds: [],
  recommendedModelTier: 'default',
  confidence: 0.85,
  reasoning: 'test judgement',
  ...overrides,
});

const disabledTools: AgentWorkflowRouteContract['toolPolicy'] = {
  workspaceEdit: 'disabled',
  webSearch: 'disabled',
  localTools: 'disabled',
};

const noApproval: AgentWorkflowRouteContract['approvalPolicy'] = {
  required: false,
};

describe('composeWorkflowControlPlane', () => {
  it('delegates wrapper composition to ControlPlaneComposer', () => {
    const input = {
      intent: makeIntent({
        targetType: 'ui',
        evidence: makeEvidence({
          asksForPlan: 1,
          hasUiTarget: 1,
          hasConcreteTarget: true,
        }),
      }),
      judgement: makeJudgement({
        primaryIntent: 'plan',
        actionAuthority: 'plan_only',
      }),
      routeKind: 'model_response' as const,
      toolPolicy: disabledTools,
      approvalPolicy: noApproval,
      missingKinds: [],
      requestRef: { id: 'req-composer', label: '요청', excerpt: '디자인 시안 3개' },
    };

    expect(ControlPlaneComposer.compose(input)).toEqual(composeWorkflowControlPlane(input));
  });

  it('returns an empty control plane when no surface need matches', () => {
    const plane = ControlPlaneComposer.compose({
      intent: makeIntent(),
      judgement: makeJudgement(),
      routeKind: 'model_response',
      toolPolicy: disabledTools,
      approvalPolicy: noApproval,
      missingKinds: [],
      requestRef: { id: 'req-empty', label: '요청', excerpt: '상태 알려줘' },
    });

    expect(plane.artifactExpectations).toEqual([]);
    expect(plane.surfaces).toEqual([]);
    expect(plane.defaultSurfaceId).toBeUndefined();
  });

  it('materializes UI design alternatives as three image artifacts and gallery surface', () => {
    const plane = composeWorkflowControlPlane({
      intent: makeIntent({
        targetType: 'ui',
        evidence: makeEvidence({
          asksForPlan: 1,
          hasUiTarget: 1,
          hasConcreteTarget: true,
        }),
      }),
      judgement: makeJudgement({
        primaryIntent: 'plan',
        actionAuthority: 'plan_only',
      }),
      routeKind: 'model_response',
      toolPolicy: disabledTools,
      approvalPolicy: noApproval,
      missingKinds: [],
      requestRef: { id: 'req-design', label: '요청', excerpt: '디자인 시안 3개' },
    });

    expect(plane.artifactExpectations).toContainEqual(expect.objectContaining({
      kind: 'image',
      count: 3,
      producedBy: 'ui_designer_subagent',
    }));
    expect(plane.surfaces).toContainEqual(expect.objectContaining({
      kind: 'design_alternative_gallery',
      alternativeCount: 3,
      presentation: 'image_gallery',
    }));
  });

  it('asks for clarification when required context is missing', () => {
    const plane = composeWorkflowControlPlane({
      intent: makeIntent(),
      judgement: makeJudgement(),
      routeKind: 'context_request',
      toolPolicy: disabledTools,
      approvalPolicy: noApproval,
      missingKinds: ['workspace_path'],
      requestRef: { id: 'req-context', label: '요청', excerpt: '문서 작성' },
    });

    expect(plane.defaultSurfaceId).toBe('surface-req-context-clarification');
    expect(plane.surfaces).toContainEqual(expect.objectContaining({
      kind: 'clarification_request',
      summary: expect.stringContaining('workspace_path'),
    }));
  });

  it('adds permission gate surfaces for approval-required routes', () => {
    const plane = composeWorkflowControlPlane({
      intent: makeIntent(),
      judgement: makeJudgement({ actionAuthority: 'write_after_approval' }),
      routeKind: 'workspace_edit_plan',
      toolPolicy: {
        workspaceEdit: 'approval_required',
        webSearch: 'disabled',
        localTools: 'allowed',
      },
      approvalPolicy: {
        required: true,
        approvalKind: 'workspace_edit',
        reason: '워크스페이스 쓰기는 승인 후 실행합니다.',
      },
      missingKinds: [],
      requestRef: { id: 'req-approval', label: '요청', excerpt: '수정해줘' },
    });

    expect(plane.surfaces).toContainEqual(expect.objectContaining({
      kind: 'permission_gate',
      permission: 'workspace.edit',
      approvalKind: 'workspace_edit',
    }));
  });

  it('keeps workspace edit coordination visible even when write is already granted', () => {
    const plane = composeWorkflowControlPlane({
      intent: makeWorkspaceChangeIntent({ writePermission: 'granted' }),
      judgement: makeJudgement({
        primaryIntent: 'edit_workspace',
        actionAuthority: 'write_granted',
      }),
      routeKind: 'workspace_edit_plan',
      toolPolicy: {
        workspaceEdit: 'enabled',
        webSearch: 'disabled',
        localTools: 'allowed',
      },
      approvalPolicy: noApproval,
      missingKinds: [],
      requestRef: { id: 'req-granted', label: '요청', excerpt: '수정해줘' },
    });

    expect(plane.surfaces).toContainEqual(expect.objectContaining({
      kind: 'permission_gate',
      recommendedAction: 'resume_without_approval',
    }));
  });

  it('adds scope adjustment when workspace change is downgraded to plan-only', () => {
    const plane = composeWorkflowControlPlane({
      intent: makeWorkspaceChangeIntent({ writePermission: 'ask_first' }),
      judgement: makeJudgement({
        primaryIntent: 'edit_workspace',
        actionAuthority: 'plan_only',
      }),
      routeKind: 'context_request',
      toolPolicy: disabledTools,
      approvalPolicy: noApproval,
      missingKinds: [],
      requestRef: { id: 'req-scope', label: '요청', excerpt: '수정하지 말고 계획' },
    });

    expect(plane.surfaces).toContainEqual(expect.objectContaining({
      kind: 'scope_adjustment',
      proposedScope: 'plan_only',
    }));
  });
});
