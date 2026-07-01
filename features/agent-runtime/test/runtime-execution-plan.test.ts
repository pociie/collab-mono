import { describe, expect, it } from 'vitest';
import {
  RuntimeAssemblyPolicy,
  RuntimeExecutionReadinessIssues,
  RuntimeExecutionOutput,
  RuntimeExecutionPlan,
  RuntimeAgentAssignmentOrigin,
  RuntimeModelChoicePresence,
  RuntimeOrchestrationScopePresence,
  RuntimeWorkspaceRequirement,
  RuntimeWorkspaceRequirementReasons,
} from '../domain/runtime-session/index.js';

describe('RuntimeExecutionPlan', () => {
  it('builds assembly policy material without exposing mutable source policy', () => {
    const toolPolicy = {
      workspaceEdit: 'proposalOnly',
      nested: {
        providerNativeTools: 'allowed',
      },
    };
    const policy = RuntimeAssemblyPolicy.from({
      toolPolicy,
      confidencePolicy: {
        preparationPolicyMaterial: () => ({
          confidenceThreshold: 0.72,
          spawnBudgetHint: 2,
          lowConfidenceAction: 'add_review_agent',
        }),
      },
    });

    toolPolicy.workspaceEdit = 'mutated';
    toolPolicy.nested.providerNativeTools = 'mutated';
    const snapshot = policy.snapshot() as {
      toolPolicy: {
        workspaceEdit: string;
        nested: {
          providerNativeTools: string;
        };
      };
      confidenceThreshold?: number;
      spawnBudgetHint?: number;
      lowConfidenceAction?: string;
    };
    snapshot.toolPolicy.workspaceEdit = 'read-mutated';
    snapshot.toolPolicy.nested.providerNativeTools = 'read-mutated';

    expect(policy.snapshot()).toEqual({
      toolPolicy: {
        workspaceEdit: 'proposalOnly',
        nested: {
          providerNativeTools: 'allowed',
        },
      },
      confidenceThreshold: 0.72,
      spawnBudgetHint: 2,
      lowConfidenceAction: 'add_review_agent',
    });
  });

  it('assembles runtime execution choices from assembly decisions', () => {
    const plan = RuntimeExecutionPlan.fromAssembly({
      planId: 'assembly-1',
      requestRefId: 'req-1',
      route: 'model_response',
      workspacePath: '/workspace',
      workAreaIds: ['front'],
      boundFlowIds: ['flow-1'],
      primaryFlowId: 'flow-1',
      providerId: 'openai',
      model: 'gpt-test',
      agent: {
        id: 'frontend',
        name: 'Frontend',
        tier: 'personal',
        scope: ['front'],
      },
      agentSource: 'compiled-artifact',
      outputContract: {
        kind: 'text',
        requiresVerification: false,
      },
      toolPolicy: { workspaceEdit: 'disabled' },
    });

    expect(plan.toSnapshot()).toMatchObject({
      id: 'assembly-1-runtime',
      requestRefId: 'req-1',
      route: 'model_response',
      orchestrator: {
        workAreaIds: ['front'],
        boundFlowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
      },
      agentClaim: {
        agentId: 'frontend',
        name: 'Frontend',
        tier: 'personal',
        scope: ['front'],
        source: 'compiled-artifact',
      },
      modelSelection: {
        providerId: 'openai',
        model: 'gpt-test',
      },
    });
    expect(plan.orchestrationScope().snapshot()).toEqual({
      workAreaIds: ['front'],
      boundFlowIds: ['flow-1'],
      primaryFlowId: 'flow-1',
      hasWorkAreas: true,
      hasBoundFlows: true,
    });
    expect(plan.orchestrationScope().presence().hasWorkAreas()).toBe(true);
    expect(plan.orchestrationScope().presence().hasBoundFlows()).toBe(true);
  });

  it('claims a dynamic fallback agent when no agent is assigned', () => {
    const plan = RuntimeExecutionPlan.fromAssembly({
      planId: 'assembly-dynamic',
      requestRefId: 'req-1',
      route: 'status_query',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'default',
      outputContract: {
        kind: 'text',
        requiresVerification: false,
      },
      toolPolicy: {},
    });

    expect(plan.agentClaim()).toEqual({
      agentId: 'dynamic',
      tier: 'dynamic',
      scope: [],
      source: 'dynamic-fallback',
    });
    expect(RuntimeAgentAssignmentOrigin.fromClaim(plan.agentClaim()).dynamicFallback()).toBe(true);
  });

  it('expresses runtime execution identity as a reusable value object', () => {
    const plan = RuntimeExecutionPlan.fromAssembly({
      planId: 'assembly-identity',
      requestRefId: 'req-identity',
      route: 'workspace_edit_plan',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'default',
      outputContract: {
        kind: 'workspace_edit_plan',
        requiresVerification: false,
      },
      toolPolicy: {},
    });

    const ref = plan.ref();
    const snapshot = ref.snapshot() as { id: string; requestRefId: string; route: string };
    snapshot.id = 'mutated';
    snapshot.requestRefId = 'mutated';
    snapshot.route = 'model_response';

    expect(ref.id()).toBe('assembly-identity-runtime');
    expect(ref.requestRefId()).toBe('req-identity');
    expect(ref.route()).toBe('workspace_edit_plan');
    expect(ref.snapshot()).toEqual({
      id: 'assembly-identity-runtime',
      requestRefId: 'req-identity',
      route: 'workspace_edit_plan',
    });
  });

  it('keeps runtime execution choices behind a domain object', () => {
    const plan = RuntimeExecutionPlan.fromSnapshot({
      id: 'assembly-1-runtime',
      requestRefId: 'req-1',
      route: 'workspace_edit_plan',
      workspacePath: '/workspace',
      orchestrator: {
        workAreaIds: ['front'],
        boundFlowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
      },
      agentClaim: {
        agentId: 'frontend',
        name: 'Frontend',
        tier: 'team',
        scope: ['front'],
        source: 'team-settings',
      },
      modelSelection: {
        providerId: 'openai',
        model: 'gpt-test',
      },
      outputContract: {
        kind: 'workspace_edit_plan',
        schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
        requiresVerification: true,
      },
      toolPolicy: { workspaceEdit: 'proposalOnly' },
    });

    expect(plan.assignedAgentId()).toBe('frontend');
    expect(plan.agentAssignment().snapshot()).toEqual({
      assignedAgentId: 'frontend',
      claim: {
        agentId: 'frontend',
        name: 'Frontend',
        tier: 'team',
        scope: ['front'],
        source: 'team-settings',
      },
      dynamicFallback: false,
    });
    expect(plan.requiresWorkspace()).toBe(true);
    expect(plan.workspaceRequirement().snapshot()).toEqual({
      required: true,
      workspacePath: '/workspace',
      reasons: ['workspace_edit_plan_route', 'workspace_path_provided'],
    });
    expect(plan.modelSelection()).toEqual({ providerId: 'openai', model: 'gpt-test' });
    expect(plan.modelChoice().snapshot()).toEqual({
      providerId: 'openai',
      model: 'gpt-test',
      hasProvider: true,
      hasModel: true,
    });
    expect(plan.modelChoice().presence().hasProvider()).toBe(true);
    expect(plan.modelChoice().presence().hasModel()).toBe(true);
    expect(plan.outputContract()).toEqual({
      kind: 'workspace_edit_plan',
      schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
      requiresVerification: true,
    });
    expect(plan.output().kindLabel()).toBe('workspace_edit_plan');
    expect(plan.output().declaresContract()).toBe(true);
    expect(plan.output().outputFromText('plan')).toEqual({
      kind: 'workspace_edit_plan',
      value: 'plan',
      summary: 'workspace edit plan',
      requiresApproval: true,
    });
    expect(plan.outputRequirement().snapshot()).toEqual({
      kind: 'workspace_edit_plan',
      requiresStructuredGeneration: false,
      requiresHumanApproval: true,
      requiresVerification: true,
      workflowExpectedOutput: 'workspace_edit_plan',
    });
    expect(plan.outputRequirement().verificationEvidenceIds()).toEqual(['output_contract.requires_verification']);
  });

  it('normalizes external output contract snapshots for runtime execution output reads', () => {
    const output = RuntimeExecutionOutput.from({
      kind: 'text',
      summary: 'plain answer',
    });

    expect(output.outputFromText('done')).toEqual({
      kind: 'text',
      content: 'done',
      summary: 'plain answer',
    });
    expect(output.snapshot()).toMatchObject({
      contract: {
        kind: 'text',
        requiresVerification: false,
      },
      requirement: {
        requiresVerification: false,
      },
    });
  });

  it('returns isolated snapshots for collection fields', () => {
    const source: RuntimeExecutionPlanMutableFixture = {
      id: 'assembly-1-runtime',
      requestRefId: 'req-1',
      route: 'model_response' as const,
      orchestrator: {
        workAreaIds: ['front'],
        boundFlowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
      },
      agentClaim: {
        agentId: 'frontend',
        tier: 'team' as const,
        scope: ['front'],
        source: 'team-settings' as const,
      },
      modelSelection: {},
      outputContract: {
        kind: 'text' as const,
        requiresVerification: false,
      },
      toolPolicy: {
        workspaceEdit: 'proposalOnly',
        approvedRoots: ['/workspace'],
        expiresAt: new Date('2026-06-29T00:00:00.000Z'),
        nested: {
          blockedPatterns: ['.env'],
          reviewedAt: new Date('2026-06-29T00:00:01.000Z'),
        },
      },
    };

    const plan = RuntimeExecutionPlan.fromSnapshot(source);
    source.orchestrator.workAreaIds.push('mutated');
    source.agentClaim.scope.push('mutated');
    source.toolPolicy.approvedRoots.push('/mutated');
    source.toolPolicy.expiresAt.setUTCFullYear(2030);
    source.toolPolicy.nested.blockedPatterns.push('mutated');
    source.toolPolicy.nested.reviewedAt.setUTCFullYear(2030);

    const snapshot = plan.toSnapshot() as RuntimeExecutionPlanMutableFixture;
    snapshot.orchestrator.workAreaIds.push('snapshot-mutated');
    snapshot.agentClaim?.scope.push('snapshot-mutated');
    snapshot.toolPolicy.approvedRoots.push('/snapshot-mutated');
    snapshot.toolPolicy.expiresAt.setUTCFullYear(2031);
    snapshot.toolPolicy.nested.blockedPatterns.push('snapshot-mutated');
    snapshot.toolPolicy.nested.reviewedAt.setUTCFullYear(2031);

    expect(plan.toSnapshot().orchestrator.workAreaIds).toEqual(['front']);
    expect(plan.agentClaim()?.scope).toEqual(['front']);
    expect(plan.agentAssignment().claim()?.scope).toEqual(['front']);
    expect(plan.toSnapshot().toolPolicy.approvedRoots).toEqual(['/workspace']);
    expect(plan.toSnapshot().toolPolicy.expiresAt.toISOString()).toBe('2026-06-29T00:00:00.000Z');
    expect(plan.toSnapshot().toolPolicy.nested.blockedPatterns).toEqual(['.env']);
    expect(plan.toSnapshot().toolPolicy.nested.reviewedAt.toISOString()).toBe('2026-06-29T00:00:01.000Z');
    const scopeSnapshot = plan.orchestrationScope().snapshot() as RuntimeOrchestrationScopeMutableFixture;
    scopeSnapshot.workAreaIds.push('scope-mutated');
    scopeSnapshot.boundFlowIds.push('scope-mutated');

    expect(plan.orchestrationScope().workAreaIds()).toEqual(['front']);
    expect(plan.orchestrationScope().boundFlowIds()).toEqual(['flow-1']);
  });

  it('expresses dynamic fallback assignment as a reusable value object', () => {
    const plan = RuntimeExecutionPlan.fromAssembly({
      planId: 'assembly-dynamic',
      requestRefId: 'req-1',
      route: 'status_query',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'default',
      outputContract: {
        kind: 'text',
        requiresVerification: false,
      },
      toolPolicy: {},
    });

    expect(plan.agentAssignment().snapshot()).toEqual({
      assignedAgentId: 'dynamic',
      claim: {
        agentId: 'dynamic',
        tier: 'dynamic',
        scope: [],
        source: 'dynamic-fallback',
      },
      dynamicFallback: true,
    });
    expect(plan.assignedAgentId()).toBe('dynamic');
  });

  it('expresses missing model selection as a reusable value object', () => {
    const plan = RuntimeExecutionPlan.fromAssembly({
      planId: 'assembly-default-model',
      requestRefId: 'req-1',
      route: 'model_response',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'default',
      outputContract: {
        kind: 'text',
        requiresVerification: false,
      },
      toolPolicy: {},
    });

    expect(plan.modelChoice().snapshot()).toEqual({
      providerId: undefined,
      model: undefined,
      hasProvider: false,
      hasModel: false,
    });
    expect(plan.modelSelection()).toEqual({
      providerId: undefined,
      model: undefined,
    });
  });

  it('expresses runtime execution output as a reusable value object', () => {
    const outputContract = {
      kind: 'workspace_edit_plan' as const,
      schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
      requiresVerification: true,
    };
    const plan = RuntimeExecutionPlan.fromAssembly({
      planId: 'assembly-output',
      requestRefId: 'req-1',
      route: 'workspace_edit_plan',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'default',
      outputContract,
      toolPolicy: {},
    });

    outputContract.schemaName = 'MUTATED_SCHEMA';
    const output = plan.output();
    const returnedContract = output.contract() as { schemaName?: string };
    returnedContract.schemaName = 'RETURNED_MUTATION';

    expect(output.snapshot()).toEqual({
      contract: {
        kind: 'workspace_edit_plan',
        schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
        requiresVerification: true,
      },
      requirement: {
        kind: 'workspace_edit_plan',
        requiresStructuredGeneration: false,
        requiresHumanApproval: true,
        requiresVerification: true,
        workflowExpectedOutput: 'workspace_edit_plan',
      },
    });
    expect(output.workflowExpectedOutput()).toBe('workspace_edit_plan');
    expect(output.requiresVerification()).toBe(true);
    expect(plan.outputContract()).toEqual({
      kind: 'workspace_edit_plan',
      schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
      requiresVerification: true,
    });
    expect(plan.outputRequirement().snapshot()).toEqual(output.snapshot().requirement);
  });

  it('expresses runtime tool policy as a reusable value object', () => {
    const plan = RuntimeExecutionPlan.fromAssembly({
      planId: 'assembly-tool-policy',
      requestRefId: 'req-1',
      route: 'model_response',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'default',
      outputContract: {
        kind: 'text',
        requiresVerification: false,
      },
      toolPolicy: {
        workspaceEdit: 'proposalOnly',
        approvedRoots: ['/workspace'],
        expiresAt: new Date('2026-06-29T00:00:00.000Z'),
        nested: {
          blockedPatterns: ['.env'],
          reviewedAt: new Date('2026-06-29T00:00:01.000Z'),
        },
      },
    });

    const policy = plan.toolPolicy();
    const returned = policy.policy() as RuntimeExecutionToolPolicyMutableFixture;
    const snapshot = policy.snapshot() as { policy: RuntimeExecutionToolPolicyMutableFixture };
    const planPolicySnapshot = plan.toolPolicySnapshot() as RuntimeExecutionToolPolicyMutableFixture;

    returned.approvedRoots.push('/returned-mutated');
    returned.expiresAt.setUTCFullYear(2030);
    returned.nested.blockedPatterns.push('returned-mutated');
    returned.nested.reviewedAt.setUTCFullYear(2030);
    snapshot.policy.approvedRoots.push('/snapshot-mutated');
    snapshot.policy.expiresAt.setUTCFullYear(2031);
    snapshot.policy.nested.blockedPatterns.push('snapshot-mutated');
    snapshot.policy.nested.reviewedAt.setUTCFullYear(2031);
    planPolicySnapshot.approvedRoots.push('/plan-snapshot-mutated');

    expect((policy.policy() as RuntimeExecutionToolPolicyMutableFixture).approvedRoots)
      .toEqual(['/workspace']);
    expect((policy.policy() as RuntimeExecutionToolPolicyMutableFixture).expiresAt.toISOString())
      .toBe('2026-06-29T00:00:00.000Z');
    expect((policy.policy() as RuntimeExecutionToolPolicyMutableFixture).nested.blockedPatterns)
      .toEqual(['.env']);
    expect((policy.policy() as RuntimeExecutionToolPolicyMutableFixture).nested.reviewedAt.toISOString())
      .toBe('2026-06-29T00:00:01.000Z');
    expect((plan.toSnapshot().toolPolicy as RuntimeExecutionToolPolicyMutableFixture).approvedRoots)
      .toEqual(['/workspace']);
  });

  it('expresses execution start readiness as a reusable value object', () => {
    const plan = RuntimeExecutionPlan.fromAssembly({
      planId: 'assembly-readiness',
      requestRefId: 'req-1',
      route: 'workspace_edit_plan',
      workspacePath: '/workspace',
      workAreaIds: ['front'],
      boundFlowIds: ['flow-1'],
      primaryFlowId: 'flow-1',
      providerId: 'openai',
      model: 'gpt-test',
      outputContract: {
        kind: 'workspace_edit_plan',
        schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
        requiresVerification: true,
      },
      toolPolicy: {},
    });

    const readiness = plan.executionReadiness();

    expect(readiness.canStartRuntimeRequest()).toBe(true);
    expect(readiness.issues()).toEqual([]);
    expect(readiness.requiresWorkspace()).toBe(true);
    expect(readiness.usesDynamicFallbackAgent()).toBe(true);
    expect(readiness.requiresVerification()).toBe(true);
    expect(readiness.snapshot()).toMatchObject({
      canStartRuntimeRequest: true,
      issues: [],
      agent: {
        assignedAgentId: 'dynamic',
        dynamicFallback: true,
      },
      model: {
        providerId: 'openai',
        model: 'gpt-test',
        hasProvider: true,
        hasModel: true,
      },
      workspace: {
        required: true,
        workspacePath: '/workspace',
      },
      output: {
        requirement: {
          workflowExpectedOutput: 'workspace_edit_plan',
          requiresVerification: true,
        },
      },
    });
  });

  it('expresses execution profile as a reusable value object', () => {
    const plan = RuntimeExecutionPlan.fromAssembly({
      planId: 'assembly-profile',
      requestRefId: 'req-profile',
      route: 'workspace_edit_plan',
      workspacePath: '/workspace',
      workAreaIds: ['front'],
      boundFlowIds: ['flow-1'],
      primaryFlowId: 'flow-1',
      providerId: 'openai',
      model: 'gpt-test',
      agent: {
        id: 'frontend',
        name: 'Frontend',
        tier: 'team',
        scope: ['front'],
      },
      outputContract: {
        kind: 'workspace_edit_plan',
        schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
        requiresVerification: true,
      },
      toolPolicy: {},
    });

    const profile = plan.executionProfile();
    const snapshot = profile.snapshot() as RuntimeExecutionProfileMutableFixture;

    snapshot.agent.claim?.scope.push('mutated');
    snapshot.workspace.reasons.push('mutated');
    snapshot.orchestrator.workAreaIds.push('mutated');
    snapshot.output.contract.schemaName = 'MUTATED_SCHEMA';

    expect(profile.requestRefId()).toBe('req-profile');
    expect(profile.route()).toBe('workspace_edit_plan');
    expect(profile.assignedAgentId()).toBe('frontend');
    expect(profile.usesDynamicFallbackAgent()).toBe(false);
    expect(profile.modelSelection()).toEqual({
      providerId: 'openai',
      model: 'gpt-test',
    });
    expect(profile.requiresWorkspace()).toBe(true);
    expect(profile.workflowExpectedOutput()).toBe('workspace_edit_plan');
    expect(profile.requiresVerification()).toBe(true);
    expect(profile.executionOrchestrator()).toEqual({
      workAreaIds: ['front'],
      boundFlowIds: ['flow-1'],
      primaryFlowId: 'flow-1',
    });
    expect(profile.outputContract()).toEqual({
      kind: 'workspace_edit_plan',
      schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
      requiresVerification: true,
    });
    expect(plan.modelSelection()).toEqual(profile.modelSelection());
    expect(plan.outputContract()).toEqual(profile.outputContract());
    expect(plan.toSnapshot()).toMatchObject({
      requestRefId: 'req-profile',
      orchestrator: {
        workAreaIds: ['front'],
      },
      agentClaim: {
        scope: ['front'],
      },
      outputContract: {
        schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
      },
    });
  });

  it('records a readiness issue when workspace execution lacks a workspace path', () => {
    const plan = RuntimeExecutionPlan.fromAssembly({
      planId: 'assembly-readiness-blocked',
      requestRefId: 'req-1',
      route: 'workspace_edit_plan',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'default',
      outputContract: {
        kind: 'workspace_edit_plan',
        requiresVerification: false,
      },
      toolPolicy: {},
    });

    const readiness = plan.executionReadiness();
    const workspace = plan.workspaceRequirement();
    const issues = RuntimeExecutionReadinessIssues.fromWorkspace(workspace);
    const snapshot = readiness.snapshot();
    (snapshot.issues as string[]).push('mutated');
    (snapshot.workspace.reasons as string[]).push('mutated');

    expect(workspace.missingRequiredPath()).toBe(true);
    expect(issues.canStartRuntimeRequest()).toBe(false);
    expect(issues.issueCodes()).toEqual(['workspace_required_without_path']);
    expect(readiness.canStartRuntimeRequest()).toBe(false);
    expect(readiness.issues()).toEqual(['workspace_required_without_path']);
    expect(readiness.snapshot().issues).toEqual(['workspace_required_without_path']);
    expect(readiness.snapshot().workspace.reasons).toEqual(['workspace_edit_plan_route']);
  });

  it('keeps readiness issue material empty when workspace requirements are satisfied', () => {
    const issues = RuntimeExecutionReadinessIssues.fromWorkspace(
      RuntimeWorkspaceRequirement.from({
        route: 'workspace_edit_plan',
        workspacePath: '/workspace',
      }),
    );

    expect(issues.canStartRuntimeRequest()).toBe(true);
    expect(issues.issueCodes()).toEqual([]);
  });

  it('expresses workspace requirement reasons before workspace readiness reuses them', () => {
    const reasons = RuntimeWorkspaceRequirementReasons.from({
      route: 'workspace_edit_plan',
      workspacePath: '/workspace',
    });
    const noRequirementReasons = RuntimeWorkspaceRequirementReasons.from({
      route: 'model_response',
    });

    expect(reasons.required()).toBe(true);
    expect(reasons.reasonCodes()).toEqual([
      'workspace_edit_plan_route',
      'workspace_path_provided',
    ]);
    expect(noRequirementReasons.required()).toBe(false);
    expect(noRequirementReasons.reasonCodes()).toEqual([]);
  });

  it('expresses model choice and orchestration presence as reusable read materials', () => {
    const completeModel = RuntimeModelChoicePresence.from({
      providerId: 'openai',
      model: 'gpt-test',
    });
    const missingModel = RuntimeModelChoicePresence.from({});
    const scopedOrchestration = RuntimeOrchestrationScopePresence.from({
      workAreaIds: ['front'],
      boundFlowIds: ['flow-1'],
    });
    const emptyOrchestration = RuntimeOrchestrationScopePresence.from({
      workAreaIds: [],
      boundFlowIds: [],
    });

    expect(completeModel.hasProvider()).toBe(true);
    expect(completeModel.hasModel()).toBe(true);
    expect(missingModel.hasProvider()).toBe(false);
    expect(missingModel.hasModel()).toBe(false);
    expect(scopedOrchestration.hasWorkAreas()).toBe(true);
    expect(scopedOrchestration.hasBoundFlows()).toBe(true);
    expect(emptyOrchestration.hasWorkAreas()).toBe(false);
    expect(emptyOrchestration.hasBoundFlows()).toBe(false);
  });

  it('expresses agent assignment origin before dynamic fallback decisions reuse it', () => {
    const compiledOrigin = RuntimeAgentAssignmentOrigin.fromClaim({
      agentId: 'frontend',
      tier: 'personal',
      scope: ['front'],
      source: 'compiled-artifact',
    });
    const fallbackOrigin = RuntimeAgentAssignmentOrigin.fromClaim({
      agentId: 'dynamic',
      tier: 'dynamic',
      scope: [],
      source: 'dynamic-fallback',
    });

    expect(compiledOrigin.source()).toBe('compiled-artifact');
    expect(compiledOrigin.dynamicFallback()).toBe(false);
    expect(fallbackOrigin.source()).toBe('dynamic-fallback');
    expect(fallbackOrigin.dynamicFallback()).toBe(true);
  });
});

type RuntimeExecutionPlanMutableFixture = {
  id: string;
  requestRefId: string;
  route: 'model_response';
  orchestrator: {
    workAreaIds: string[];
    boundFlowIds: string[];
    primaryFlowId: string;
  };
  agentClaim: {
    agentId: string;
    tier: 'team';
    scope: string[];
    source: 'team-settings';
  };
  modelSelection: Record<string, never>;
  outputContract: {
    kind: 'text';
    requiresVerification: boolean;
  };
  toolPolicy: {
    workspaceEdit: 'proposalOnly';
    approvedRoots: string[];
    expiresAt: Date;
    nested: {
      blockedPatterns: string[];
      reviewedAt: Date;
    };
  };
};

type RuntimeOrchestrationScopeMutableFixture = {
  workAreaIds: string[];
  boundFlowIds: string[];
  primaryFlowId: string;
  hasWorkAreas: boolean;
  hasBoundFlows: boolean;
};

type RuntimeExecutionToolPolicyMutableFixture = RuntimeExecutionPlanMutableFixture['toolPolicy'];

type RuntimeExecutionProfileMutableFixture = ReturnType<ReturnType<RuntimeExecutionPlan['executionProfile']>['snapshot']> & {
  agent: {
    assignedAgentId?: string;
    claim?: {
      agentId: string;
      tier: 'team' | 'personal' | 'dynamic';
      scope: string[];
      source: 'compiled-artifact' | 'team-settings' | 'dynamic-fallback';
    };
    dynamicFallback: boolean;
  };
  workspace: {
    required: boolean;
    workspacePath?: string;
    reasons: string[];
  };
  output: {
    contract: {
      kind: 'text' | 'structured' | 'workspace_edit_plan';
      schemaName?: string;
      requiresVerification: boolean;
    };
  };
  orchestrator: {
    workAreaIds: string[];
    boundFlowIds: string[];
    primaryFlowId: string;
    hasWorkAreas: boolean;
    hasBoundFlows: boolean;
  };
};
