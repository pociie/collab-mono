import { describe, expect, it } from 'vitest';
import {
  AgentWorkflowRoute,
  AgentSelection,
  compileAgentWorkflowRouteDecision,
  compileAgentWorkflowRouteContract,
  DeterministicRouteJudgement,
  RouteContextPlan,
  RouteContractCompiler,
  RouteExecutionPolicy,
  RouteGovernanceOutcomeProjection,
} from '../domain/execution/agent-workflow-route-contract.js';
import { RouteGovernance } from '../domain/execution/agent-workflow-route-governance.domain-policy.js';
import {
  evaluateConversationRouteGovernance,
  normalizeConversationRouteGovernancePosture,
} from '../domain/execution/conversation-route-governance-posture.domain-policy.js';
import type {
  GovernedRouteDecision,
  LlmRouteJudgement,
} from '../domain/execution/agent-workflow-route-contract.js';
import type {
  InstructionIntent,
  InstructionIntentEvidence,
} from '../domain/input/instruction-intent.js';

const evidence = (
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

const intent = (overrides: Partial<InstructionIntent> = {}): InstructionIntent =>
  ({
    kind: 'workspace_change_requested',
    confidence: 0.83,
    reason: '테스트 요청',
    targetType: 'workspace',
    targetRefs: ['README.md'],
    writePermission: 'ask_first',
    evidence: evidence({
      hasWorkspaceTarget: 1,
      hasConcreteTarget: true,
    }),
    ...overrides,
  }) as Extract<InstructionIntent, { kind: 'workspace_change_requested' }>;

const judgement = (overrides: Partial<LlmRouteJudgement> = {}): LlmRouteJudgement => ({
  primaryIntent: 'edit_workspace',
  workflowTopology: 'orchestrator_worker',
  actionAuthority: 'write_after_approval',
  complexity: 'compound',
  risk: 'medium',
  needsHumanDecision: true,
  needsMoreContext: false,
  selectedAgentIds: [],
  requiredCapabilities: ['workspace.read'],
  requiredContextKinds: ['workspace_path'],
  recommendedModelTier: 'default',
  confidence: 0.86,
  reasoning: '테스트 판단',
  ...overrides,
});

const governed = (overrides: Partial<GovernedRouteDecision> = {}): GovernedRouteDecision => ({
  judgement: judgement(),
  allowed: true,
  finalAuthority: 'write_after_approval',
  policyAdjustments: [],
  ...overrides,
});

describe('Agent workflow route contract objects', () => {
  it('creates deterministic judgement from intent and route', () => {
    const snapshot = DeterministicRouteJudgement.from({
      intent: intent({
        targetType: 'ui',
        evidence: evidence({
          hasUiTarget: 1,
          hasConcreteTarget: true,
        }),
      }),
      route: 'workspace_edit_plan',
      availableAgents: [
        {
          agentId: 'agent-ui',
          label: 'UI Agent',
          role: 'designer',
          capabilities: ['workspace.read', 'workspace.edit.proposal'],
          preferredTopologies: ['orchestrator_worker'],
          toolPolicyHints: [],
          contextRequirements: [],
          qualityScore: 0.9,
        },
      ],
    }).toSnapshot();

    expect(snapshot.primaryIntent).toBe('edit_workspace');
    expect(snapshot.workflowTopology).toBe('orchestrator_worker');
    expect(snapshot.actionAuthority).toBe('write_after_approval');
    expect(snapshot.selectedAgentIds).toEqual(['agent-ui']);
    expect(snapshot.requiredContextKinds).toEqual(['workspace_path']);
  });

  it('maps governed authority to runtime tool and approval policies', () => {
    const policy = RouteExecutionPolicy.from(governed());

    expect(policy.toolPolicy()).toEqual({
      workspaceEdit: 'approval_required',
      webSearch: 'disabled',
      localTools: 'allowed',
    });
    expect(policy.approvalPolicy()).toEqual(
      expect.objectContaining({
        required: true,
        approvalKind: 'workspace_edit',
      }),
    );

    expect(
      RouteExecutionPolicy.from(
        governed({
          finalAuthority: 'write_granted',
        }),
      ).toolPolicy().workspaceEdit,
    ).toBe('enabled');
  });

  it('applies route governance through policy objects', () => {
    const decision = RouteGovernance.decide({
      judgement: judgement({
        actionAuthority: 'write_granted',
        risk: 'high',
      }),
      intent: intent(),
      route: 'workspace_edit_plan',
      hasWorkspacePath: true,
      hasWriteAccess: true,
    });

    expect(decision.finalAuthority).toBe('write_after_approval');
    expect(decision.policyAdjustments).toContainEqual(
      expect.objectContaining({
        ruleId: 'high-risk-requires-human-interrupt',
      }),
    );
  });

  it('preserves blocked route governance outcome in the compiled contract', () => {
    const contract = compileAgentWorkflowRouteContract({
      intent: intent(),
      route: 'workspace_edit_plan',
      requestRef: { id: 'req-blocked', label: '요청', excerpt: 'README 수정' },
      workspacePath: '/workspace',
      hasWriteAccess: false,
      judgement: judgement({
        actionAuthority: 'write_granted',
        needsHumanDecision: false,
        selectedAgentIds: [],
      }),
    });

    expect(contract.governanceOutcome).toEqual({
      allowed: false,
      status: 'blocked',
      blockedReason: '워크스페이스 쓰기 권한이 없습니다.',
      stopCondition: '워크스페이스 쓰기 권한이 없습니다.',
      requiredActions: ['resolve_policy:workspace-write-requires-access'],
      policyRuleIds: ['workspace-write-requires-access'],
    });
    expect(
      AgentWorkflowRoute.fromContract(contract)
        .executionExpectation()
        .canExecuteWithoutHumanDecision(),
    ).toBe(false);
  });

  it('projects governance outcome statuses for context, approval, review, and ready routes', () => {
    expect(
      RouteGovernanceOutcomeProjection.from({
        governed: governed({ judgement: judgement({ needsMoreContext: true }) }),
        routeKind: 'context_request',
        topology: 'direct',
        missingKinds: ['workspace_path'],
        approvalRequired: false,
      }),
    ).toMatchObject({
      status: 'needs_context',
      requiredActions: ['provide_context:workspace_path'],
      stopCondition: 'route_governance_needs_context',
    });

    expect(
      RouteGovernanceOutcomeProjection.from({
        governed: governed(),
        routeKind: 'workspace_edit_plan',
        topology: 'orchestrator_worker',
        missingKinds: [],
        approvalRequired: true,
      }),
    ).toMatchObject({
      status: 'needs_approval',
      requiredActions: ['settle_approval'],
    });

    expect(
      RouteGovernanceOutcomeProjection.from({
        governed: governed({ judgement: judgement({ needsHumanDecision: true }) }),
        routeKind: 'failure_recovery',
        topology: 'direct',
        missingKinds: [],
        approvalRequired: false,
      }),
    ).toMatchObject({
      status: 'review_required',
      requiredActions: ['record_human_or_reviewer_decision'],
    });

    expect(
      RouteGovernanceOutcomeProjection.from({
        governed: governed({ judgement: judgement({ needsHumanDecision: false }) }),
        routeKind: 'model_response',
        topology: 'direct',
        missingKinds: [],
        approvalRequired: false,
      }),
    ).toMatchObject({
      status: 'ready',
      requiredActions: [],
      stopCondition: undefined,
    });
  });

  it('adds continuation context to route context plans', () => {
    const plan = RouteContextPlan.from({
      intent: intent(),
      route: 'workspace_edit_plan',
      baseRequiredKinds: ['workspace_path'],
      continuationSignal: {
        present: true,
        scopeHint: 'previous_session',
        phrases: ['이어서'],
        confidence: 0.8,
        shouldRequireStateMatch: false,
      },
      availableContextKinds: [],
    }).toSnapshot();

    expect(plan.requiredKinds).toEqual(['workspace_path']);
    expect(plan.optionalKinds).toContain('session_continuation');
    expect(plan.missingKinds).toEqual(['workspace_path']);
  });

  it('falls back to runtime dynamic agent selection when selected agents are unavailable', () => {
    const selection = AgentSelection.from(
      judgement({
        selectedAgentIds: ['missing-agent'],
        requiredCapabilities: ['workspace.read'],
      }),
      [],
    ).toSnapshot();

    expect(selection).toEqual([
      expect.objectContaining({
        agentId: 'runtime-dynamic',
        role: 'dynamic-fallback',
      }),
    ]);
  });

  it('keeps compile wrapper equivalent to RouteContractCompiler', () => {
    const input = {
      intent: intent(),
      route: 'workspace_edit_plan' as const,
      requestRef: { id: 'req-route', label: '요청', excerpt: 'README 수정' },
      workspacePath: '/workspace',
      hasWriteAccess: true,
      contextRefKinds: ['workspace_path'],
      judgement: judgement({
        actionAuthority: 'write_granted',
        needsHumanDecision: false,
        selectedAgentIds: [],
      }),
    };

    expect(RouteContractCompiler.compile(input)).toEqual(compileAgentWorkflowRouteContract(input));
  });

  it('exposes route execution expectation as a domain read object', () => {
    const contract = compileAgentWorkflowRouteContract({
      intent: intent(),
      route: 'workspace_edit_plan',
      requestRef: { id: 'req-route', label: '요청', excerpt: 'README 수정' },
      workspacePath: '/workspace',
      hasWriteAccess: true,
      contextRefKinds: ['workspace_path'],
      judgement: judgement({
        actionAuthority: 'write_granted',
        needsHumanDecision: false,
        selectedAgentIds: [],
      }),
    });
    const expectation = AgentWorkflowRoute.fromContract(contract).executionExpectation();

    expect(expectation.canExecuteWithoutHumanDecision()).toBe(true);
    expect(expectation.toSnapshot()).toEqual({
      routeId: 'route-req-route',
      routeKind: 'workspace_edit_plan',
      topology: 'orchestrator_worker',
      selectedAgentIds: ['runtime-dynamic'],
      modelTier: 'default',
      missingContextKinds: [],
      approvalRequired: false,
      governanceAllowed: true,
      governanceStatus: 'ready',
      blockedReason: undefined,
      stopCondition: undefined,
      requiredActions: [],
      workspaceEdit: 'enabled',
      webSearch: 'disabled',
      localTools: 'allowed',
      canExecuteWithoutHumanDecision: true,
    });
  });

  it('builds independent immutable strict-parity decisions in development-open posture', () => {
    const compilation = compileAgentWorkflowRouteDecision({
      intent: intent(),
      route: 'workspace_edit_plan',
      requestRef: { id: 'req-posture', label: '요청', excerpt: 'README 수정' },
      workspacePath: '/workspace',
      hasWriteAccess: true,
      contextRefKinds: ['workspace_path'],
      judgement: judgement({
        needsHumanDecision: false,
        selectedAgentIds: [],
      }),
    });
    const evaluation = evaluateConversationRouteGovernance({
      posture: { mode: 'development_open' },
      intent: intent(),
      originalRoute: 'workspace_edit_plan',
      routeContract: compilation.routeContract,
      governedDecision: compilation.governedDecision,
      hasWorkspacePath: true,
      hasWriteAccess: true,
    });

    expect(evaluation.posture).toEqual({ mode: 'development_open' });
    expect(evaluation.evaluatedDecision).toEqual(
      expect.objectContaining({
        disposition: 'require_approval',
        authority: 'write_after_approval',
      }),
    );
    expect(evaluation.effectiveDecision).toEqual(evaluation.evaluatedDecision);
    expect(evaluation.wouldBlock).toBe(false);
    expect(evaluation.ruleEvaluations).toContainEqual({
      ruleId: 'ordinary-workspace-edit-approval',
      evaluatedDecision: 'require_approval',
      effectiveDecision: 'require_approval',
      hardSafety: false,
      wouldBlock: false,
      reason: 'development_candidate_observed_strict_approval_preserved',
    });
    expect(evaluation.evaluatedDecision).not.toBe(evaluation.effectiveDecision);
    expect(evaluation.evaluatedDecision.routeContract).not.toBe(
      evaluation.effectiveDecision.routeContract,
    );
    expect(evaluation.evaluatedDecision.routeContract).not.toBe(compilation.routeContract);
    expect(evaluation.evaluatedDecision.routeContract.controlPlane).not.toBe(
      evaluation.effectiveDecision.routeContract.controlPlane,
    );
    expect(Object.isFrozen(evaluation)).toBe(true);
    expect(Object.isFrozen(evaluation.ruleEvaluations)).toBe(true);
    expect(Object.isFrozen(evaluation.evaluatedDecision.routeContract)).toBe(true);
    expect(Object.isFrozen(evaluation.evaluatedDecision.routeContract.controlPlane.surfaces)).toBe(
      true,
    );
  });

  it('records explicit denial as hard safety even when no authority adjustment was needed', () => {
    const deniedIntent = intent({
      kind: 'reply_requested',
      writePermission: 'denied',
    });
    const compilation = compileAgentWorkflowRouteDecision({
      intent: deniedIntent,
      route: 'model_response',
      requestRef: { id: 'req-denied', label: '요청', excerpt: '설명만' },
      judgement: judgement({
        primaryIntent: 'explain',
        workflowTopology: 'direct',
        actionAuthority: 'read_only',
        risk: 'low',
        needsHumanDecision: false,
        requiredContextKinds: [],
      }),
    });
    const evaluation = evaluateConversationRouteGovernance({
      posture: { mode: 'development_open' },
      intent: deniedIntent,
      originalRoute: 'model_response',
      routeContract: compilation.routeContract,
      governedDecision: compilation.governedDecision,
      hasWorkspacePath: false,
      hasWriteAccess: false,
    });

    expect(compilation.governedDecision.policyAdjustments).toEqual([]);
    expect(evaluation.effectiveDecision).toEqual(evaluation.evaluatedDecision);
    expect(evaluation.ruleEvaluations).toContainEqual({
      ruleId: 'write-denied-cannot-upgrade',
      evaluatedDecision: 'allow',
      effectiveDecision: 'allow',
      hardSafety: true,
      wouldBlock: false,
      reason: 'explicit_user_write_denial_preserved',
    });
  });

  it('defaults omitted posture to enforced and rejects malformed posture', () => {
    expect(normalizeConversationRouteGovernancePosture()).toEqual({ mode: 'enforced' });
    expect(() => normalizeConversationRouteGovernancePosture({ mode: 'open' } as never)).toThrow(
      'conversation_route_governance_posture_invalid',
    );
    expect(() =>
      normalizeConversationRouteGovernancePosture({
        mode: 'development_open',
        environment: 'test',
      } as never),
    ).toThrow('conversation_route_governance_posture_invalid');
  });
});
