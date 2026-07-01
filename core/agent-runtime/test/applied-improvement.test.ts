import { describe, expect, it } from 'vitest';
import {
  AppliedImprovementAcceptance,
  AppliedImprovementApplicationMaterial,
  AppliedImprovementPlan,
  AppliedImprovementRollbackPlan,
  type ImprovementProposal,
  type WorkflowQualityProfile,
  type HarnessQualityDashboard,
} from '../domain/quality/index.js';
import {
  agentDefined,
} from '../domain/agent-definition/index.js';
import {
  flowDeclared,
  type WorkflowDeclaration,
} from '../domain/workflow-declaration/index.js';
import {
  createApplyImprovementUseCase,
} from '../application/use-cases/apply-improvement-use-case.js';
import {
  createRollbackImprovementUseCase,
} from '../application/use-cases/rollback-improvement-use-case.js';

describe('AppliedImprovementPlan', () => {
  it('accepts a proposal through domain collaboration before building an improvement plan', () => {
    const proposal: ImprovementProposal = {
      id: 'proposal-acceptance',
      signalIds: ['workflow.avg_prompt_runs_per_step'],
      target: {
        kind: 'agent_instruction',
        agentId: 'agent-acceptance',
        appendix: 'Prefer one focused retry.',
        rationale: 'Avoid repeated attempts.',
      },
      confidence: 88,
      status: 'pending',
    };
    const profile: WorkflowQualityProfile = {
      id: 'quality-acceptance',
      declarationId: 'flow-acceptance',
      observations: [],
      signals: [],
      gates: [],
      proposals: [proposal],
    };
    const acceptance = AppliedImprovementAcceptance.accept({
      profile,
      proposalId: proposal.id,
      appliedAt: new Date('2026-06-29T00:00:00.000Z'),
    });
    const plan = acceptance.plan();
    const acceptedProfile = acceptance.profile();

    acceptedProfile.proposals[0]!.status = 'pending';

    expect(plan.appliedId()).toBe('applied-proposal-acceptance-1782691200000');
    expect(plan.sourceProposal().status()).toBe('accepted');
    expect(plan.agentInstructionChange()).toEqual({
      agentId: 'agent-acceptance',
      appendix: 'Prefer one focused retry.',
    });
    expect(acceptance.profile().proposals[0]?.status).toBe('accepted');
  });

  it('describes workflow spec changes and prepares rollback snapshots', () => {
    const proposal: ImprovementProposal = {
      id: 'proposal-spec',
      signalIds: ['workflow.feedback_resolution_rate'],
      target: {
        kind: 'workflow_spec',
        declarationId: 'flow-1',
        field: 'trigger',
        current: 'approved_event_only',
        suggested: 'approval_required',
        rationale: 'Feedback needs explicit approval.',
      },
      confidence: 75,
      status: 'accepted',
    };
    const declaration = flowDeclared('flow-1', 'planner', 'reviewer', {
      trigger: 'on output',
      content: 'selected context',
      reviewGate: 'review',
      conflictRule: 'ask operator',
    });

    const plan = AppliedImprovementPlan.fromAccepted({
      proposal,
      appliedAt: new Date('2026-06-29T00:00:00.000Z'),
    });

    expect(plan.appliedId()).toBe('applied-proposal-spec-1782691200000');
    expect(plan.workflowChange()).toEqual({
      kind: 'workflow_spec',
      declarationId: 'flow-1',
      patch: { trigger: 'approval_required' },
    });
    expect(plan.change().snapshot()).toEqual({
      description: '[flow-1] spec.trigger: approved_event_only -> approval_required',
      targetKind: 'workflow_spec',
    });
    expect(plan.changeDescription()).toBe('[flow-1] spec.trigger: approved_event_only -> approval_required');
    expect(plan.withRollback({ declarationSnapshot: declaration })).toMatchObject({
      id: 'applied-proposal-spec-1782691200000',
      rollbackSnapshot: { declarationSnapshot: declaration },
    });
  });

  it('answers the source proposal as a reusable domain value object', () => {
    const proposal: ImprovementProposal = {
      id: 'proposal-source',
      signalIds: ['workflow.feedback_resolution_rate'],
      target: {
        kind: 'workflow_spec',
        declarationId: 'flow-1',
        field: 'trigger',
        current: 'approved_event_only',
        suggested: 'approval_required',
        rationale: 'Feedback needs explicit approval.',
      },
      confidence: 75,
      status: 'accepted',
    };

    const plan = AppliedImprovementPlan.fromAccepted({
      proposal,
      appliedAt: new Date('2026-06-29T00:00:00.000Z'),
    });
    const sourceProposal = plan.sourceProposal();
    const snapshot = sourceProposal.snapshot() as unknown as {
      signalIds: string[];
      target: Extract<ImprovementProposal['target'], { kind: 'workflow_spec' }>;
    };

    expect(sourceProposal.id()).toBe('proposal-source');
    expect(sourceProposal.signalIds()).toEqual(['workflow.feedback_resolution_rate']);
    expect(sourceProposal.signalCount()).toBe(1);
    expect(sourceProposal.targetKind()).toBe('workflow_spec');
    expect(sourceProposal.confidence()).toBe(75);
    expect(sourceProposal.status()).toBe('accepted');
    expect(plan.proposalId()).toBe(sourceProposal.id());
    expect(plan.target()).toEqual(sourceProposal.target());
    expect(plan.signalIds()).toEqual(sourceProposal.signalIds());

    snapshot.signalIds.push('mutated-signal');
    snapshot.target.suggested = 'mutated';

    expect(sourceProposal.signalIds()).toEqual(['workflow.feedback_resolution_rate']);
    expect(sourceProposal.target()).toMatchObject({ suggested: 'approval_required' });
  });

  it('projects agent instruction and quality gate targets without leaking target branching to use-cases', () => {
    const agentProposal: ImprovementProposal = {
      id: 'proposal-agent',
      signalIds: ['workflow.avg_prompt_runs_per_step'],
      target: {
        kind: 'agent_instruction',
        agentId: 'agent-1',
        appendix: 'Try a different approach after failure.',
        rationale: 'Avoid repeated runs.',
      },
      confidence: 85,
      status: 'accepted',
    };
    const gateProposal: ImprovementProposal = {
      id: 'proposal-gate',
      signalIds: ['workflow.needs_review_ratio'],
      target: {
        kind: 'quality_gate',
        agentId: 'agent-1',
        gate: {
          id: 'gate-output',
          kind: 'output_format',
          agentId: 'agent-1',
          triggeredBy: 'workflow.needs_review_ratio',
          config: {},
        },
        rationale: 'Add output guardrail.',
      },
      confidence: 80,
      status: 'accepted',
    };
    const agent = agentDefined('agent-1', 'team', 'Agent', 'build');

    const agentPlan = AppliedImprovementPlan.fromAccepted({
      proposal: agentProposal,
      appliedAt: new Date('2026-06-29T00:00:00.000Z'),
    });
    const gatePlan = AppliedImprovementPlan.fromAccepted({
      proposal: gateProposal,
      appliedAt: new Date('2026-06-29T00:00:01.000Z'),
    });

    expect(agentPlan.agentInstructionChange()).toEqual({
      agentId: 'agent-1',
      appendix: 'Try a different approach after failure.',
    });
    const agentRollbackSnapshot = agentPlan.withRollback({ agentSnapshot: agent }).rollbackSnapshot.agentSnapshot;
    expect(agentRollbackSnapshot).toEqual(agent);
    expect(agentRollbackSnapshot).not.toBe(agent);
    expect(gatePlan.qualityGateChange()).toMatchObject({
      id: 'gate-output',
      kind: 'output_format',
    });
    expect(gatePlan.change().description()).toBe('[agent-1] QualityGate(output_format) 추가');
    expect(gatePlan.change().targetKind()).toBe('quality_gate');
    expect(gatePlan.changeDescription()).toBe('[agent-1] QualityGate(output_format) 추가');
  });

  it('builds application snapshots for workflow, agent, profile, and rollback without leaking target branching', () => {
    const workflowProposal: ImprovementProposal = {
      id: 'proposal-policy',
      signalIds: ['workflow.avg_prompt_runs_per_step'],
      target: {
        kind: 'execution_policy',
        declarationId: 'flow-policy',
        field: 'maxCoordination',
        current: '1',
        suggested: '2',
        rationale: 'Complex flow needs another coordination round.',
      },
      confidence: 90,
      status: 'accepted',
    };
    const agentProposal: ImprovementProposal = {
      id: 'proposal-agent-apply',
      signalIds: ['workflow.avg_prompt_runs_per_step'],
      target: {
        kind: 'agent_instruction',
        agentId: 'agent-1',
        appendix: 'Stop after two failed attempts.',
        rationale: 'Avoid repeated runs.',
      },
      confidence: 90,
      status: 'accepted',
    };
    const gateProposal: ImprovementProposal = {
      id: 'proposal-gate-apply',
      signalIds: ['workflow.needs_review_ratio'],
      target: {
        kind: 'quality_gate',
        agentId: 'agent-1',
        gate: {
          id: 'gate-review',
          kind: 'coordination_threshold',
          agentId: 'agent-1',
          triggeredBy: 'workflow.needs_review_ratio',
          config: {},
        },
        rationale: 'Review unstable outputs.',
      },
      confidence: 90,
      status: 'accepted',
    };
    const declaration = flowDeclared('flow-policy', 'planner', 'reviewer', {
      trigger: 'on output',
      content: 'selected context',
      reviewGate: 'review',
      conflictRule: 'ask operator',
    });
    const agent = {
      ...agentDefined('agent-1', 'team', 'Agent', 'build'),
      instructions: 'Existing instruction.',
    };
    const profile: WorkflowQualityProfile = {
      id: 'quality-flow-policy',
      declarationId: 'flow-policy',
      observations: [],
      signals: [],
      gates: [],
      proposals: [gateProposal],
    };

    const workflowApplication = AppliedImprovementPlan.fromAccepted({
      proposal: workflowProposal,
      appliedAt: new Date('2026-06-29T00:00:00.000Z'),
    }).applyToWorkflowDeclaration(declaration);
    const agentApplication = AppliedImprovementPlan.fromAccepted({
      proposal: agentProposal,
      appliedAt: new Date('2026-06-29T00:00:00.000Z'),
    }).applyToAgentInstruction(agent);
    const profileApplication = AppliedImprovementPlan.fromAccepted({
      proposal: gateProposal,
      appliedAt: new Date('2026-06-29T00:00:00.000Z'),
    }).applyToProfile(profile);
    const applicationSet = AppliedImprovementPlan.fromAccepted({
      proposal: workflowProposal,
      appliedAt: new Date('2026-06-29T00:00:00.000Z'),
    }).applyToResolvedTargets({
      profile: { ...profile, proposals: [workflowProposal] },
      declaration,
      agent,
    });
    const applicationMaterial = AppliedImprovementApplicationMaterial.from(applicationSet);

    expect(workflowApplication?.updatedDeclaration.policy.maxCoordination).toBe(2);
    expect(workflowApplication?.rollbackSnapshot.policy.maxCoordination).toBe(3);
    expect(agentApplication?.updatedAgent.instructions).toBe('Existing instruction.\nStop after two failed attempts.');
    expect(agentApplication?.rollbackSnapshot.instructions).toBe('Existing instruction.');
    expect(profileApplication.updatedProfile.gates).toHaveLength(1);
    expect(profileApplication.updatedProfile.proposals[0]?.status).toBe('accepted');
    expect(applicationSet.workflowApplication?.updatedDeclaration.policy.maxCoordination).toBe(2);
    expect(applicationSet.agentApplication).toBeUndefined();
    expect(applicationSet.profileApplication.updatedProfile.proposals[0]?.status).toBe('accepted');
    expect(applicationSet.applied.rollbackSnapshot.declarationSnapshot).toEqual(declaration);
    expect(applicationSet.applied.rollbackSnapshot.declarationSnapshot).not.toBe(declaration);
    expect(applicationMaterial.workflowDeclarationUpdates()[0]?.policy.maxCoordination).toBe(2);
    expect(applicationMaterial.agentDefinitionUpdates()).toEqual([]);
    expect(applicationMaterial.qualityProfileUpdates()[0]?.proposals[0]?.status).toBe('accepted');
    expect(applicationMaterial.workflowImprovementEvents()).toEqual([{
      declarationId: 'flow-policy',
      goalId: undefined,
      changeDescription: '[flow-policy] policy.maxCoordination: 1 -> 2',
      appliedAt: new Date('2026-06-29T00:00:00.000Z'),
    }]);
    const workflowEvents = applicationMaterial.workflowDeclarationImprovedEvents();
    workflowEvents[0]!.appliedAt.setUTCFullYear(2030);
    expect(workflowEvents).toEqual([{
      kind: 'WorkflowDeclarationImproved',
      declarationId: 'flow-policy',
      goalId: undefined,
      changeDescription: '[flow-policy] policy.maxCoordination: 1 -> 2',
      appliedAt: new Date('2030-06-29T00:00:00.000Z'),
    }]);
    expect(applicationMaterial.workflowDeclarationImprovedEvents()).toEqual([{
      kind: 'WorkflowDeclarationImproved',
      declarationId: 'flow-policy',
      goalId: undefined,
      changeDescription: '[flow-policy] policy.maxCoordination: 1 -> 2',
      appliedAt: new Date('2026-06-29T00:00:00.000Z'),
    }]);
    const targetResolution = AppliedImprovementPlan.fromAccepted({
      proposal: agentProposal,
      appliedAt: new Date('2026-06-29T00:00:00.000Z'),
    }).targetResolution();
    expect(targetResolution.agentId()).toBe('agent-1');
    expect(targetResolution.declarationId()).toBeUndefined();
    expect(targetResolution.requiresAgentDefinition()).toBe(true);
    expect(targetResolution.requiresWorkflowDeclaration()).toBe(false);
    expect(targetResolution.snapshot()).toEqual({
      agentId: 'agent-1',
      declarationId: undefined,
      requiresAgentDefinition: true,
      requiresWorkflowDeclaration: false,
    });
    expect(AppliedImprovementPlan.fromAccepted({
      proposal: agentProposal,
      appliedAt: new Date('2026-06-29T00:00:00.000Z'),
    }).targetRequirements()).toEqual({ agentId: 'agent-1' });
    expect(AppliedImprovementPlan.fromAccepted({
      proposal: workflowProposal,
      appliedAt: new Date('2026-06-29T00:00:00.000Z'),
    }).targetResolution().snapshot()).toEqual({
      declarationId: 'flow-policy',
      agentId: undefined,
      requiresWorkflowDeclaration: true,
      requiresAgentDefinition: false,
    });

    const plan = AppliedImprovementRollbackPlan.from({
      record: AppliedImprovementPlan.fromAccepted({
        proposal: workflowProposal,
        appliedAt: new Date('2026-06-29T00:00:00.000Z'),
      }).withRollback({ declarationSnapshot: declaration, agentSnapshot: agent }),
      profiles: [{ ...profile, proposals: [workflowProposal] }],
    });
    const rollback = plan.restoration();
    const restoration = rollback.restoration();

    expect(rollback.hasWorkflowRollback()).toBe(true);
    expect(rollback.hasAgentRollback()).toBe(true);
    expect(rollback.hasProfileUpdate()).toBe(true);
    expect(restoration.snapshot()).toEqual({
      hasWorkflowRollback: true,
      hasAgentRollback: true,
      hasProfileUpdate: true,
      restoredTargetCount: 3,
    });
    expect(restoration.hasWorkflowRollback()).toBe(rollback.hasWorkflowRollback());
    expect(restoration.hasAgentRollback()).toBe(rollback.hasAgentRollback());
    expect(restoration.hasProfileUpdate()).toBe(rollback.hasProfileUpdate());
    expect(restoration.restoredTargetCount()).toBe(3);
    expect(rollback.declarationSnapshot()).toEqual(declaration);
    expect(rollback.declarationSnapshot()).not.toBe(declaration);
    expect(rollback.agentSnapshot()).toEqual(agent);
    expect(rollback.agentSnapshot()).not.toBe(agent);
    expect(rollback.workflowDeclarationRestorations()).toEqual([declaration]);
    expect(rollback.workflowDeclarationRestorations()[0]).not.toBe(declaration);
    expect(rollback.agentDefinitionRestorations()).toEqual([agent]);
    expect(rollback.agentDefinitionRestorations()[0]).not.toBe(agent);
    expect(rollback.qualityProfileRestorations()[0]?.proposals[0]?.status).toBe('rejected');
    expect(rollback.updatedProfile()?.proposals[0]?.status).toBe('rejected');
    expect(plan.restore()).toEqual(rollback.application());
  });

  it('rejects applying an improvement when required targets were not resolved', () => {
    const workflowProposal: ImprovementProposal = {
      id: 'proposal-missing-workflow',
      signalIds: ['workflow.avg_prompt_runs_per_step'],
      target: {
        kind: 'execution_policy',
        declarationId: 'flow-missing',
        field: 'maxCoordination',
        current: '1',
        suggested: '2',
        rationale: 'Complex flow needs another coordination round.',
      },
      confidence: 90,
      status: 'accepted',
    };
    const agentProposal: ImprovementProposal = {
      id: 'proposal-missing-agent',
      signalIds: ['workflow.avg_prompt_runs_per_step'],
      target: {
        kind: 'agent_instruction',
        agentId: 'agent-missing',
        appendix: 'Stop after two failed attempts.',
        rationale: 'Avoid repeated runs.',
      },
      confidence: 90,
      status: 'accepted',
    };
    const profile: WorkflowQualityProfile = {
      id: 'quality-missing',
      declarationId: 'flow-missing',
      observations: [],
      signals: [],
      gates: [],
      proposals: [workflowProposal, agentProposal],
    };

    expect(() => AppliedImprovementPlan.fromAccepted({
      proposal: workflowProposal,
      appliedAt: new Date('2026-06-29T00:00:00.000Z'),
    }).applyToResolvedTargets({
      profile,
    })).toThrow('Declaration not found: flow-missing');

    expect(() => AppliedImprovementPlan.fromAccepted({
      proposal: agentProposal,
      appliedAt: new Date('2026-06-29T00:00:00.000Z'),
    }).applyToResolvedTargets({
      profile,
    })).toThrow('Agent not found: agent-missing');
  });

  it('keeps applied improvement material isolated from caller-owned input and returned snapshots', () => {
    const appliedAt = new Date('2026-06-29T00:00:00.000Z');
    const proposal: ImprovementProposal = {
      id: 'proposal-isolation',
      signalIds: ['workflow.needs_review_ratio'],
      target: {
        kind: 'quality_gate',
        agentId: 'agent-1',
        gate: {
          id: 'gate-isolation',
          kind: 'output_format',
          agentId: 'agent-1',
          triggeredBy: 'workflow.needs_review_ratio',
          config: {
            schema: {
              required: ['summary'],
            },
          },
        },
        rationale: 'Protect output shape.',
      },
      confidence: 90,
      status: 'accepted',
    };
    const agent = agentDefined('agent-1', 'team', 'Agent', 'build');
    const plan = AppliedImprovementPlan.fromAccepted({ proposal, appliedAt });

    proposal.signalIds.push('workflow.avg_prompt_runs_per_step');
    appliedAt.setUTCFullYear(2030);
    const proposalGateConfig = proposal.target.kind === 'quality_gate'
      ? proposal.target.gate.config
      : {};
    ((proposalGateConfig.schema as { required: string[] }).required).push('details');

    const applied = plan.withRollback({ agentSnapshot: agent });
    expect(applied.id).toBe('applied-proposal-isolation-1782691200000');
    expect(applied.appliedAt.toISOString()).toBe('2026-06-29T00:00:00.000Z');
    expect(applied.signalIds).toEqual(['workflow.needs_review_ratio']);
    expect(applied.target).toMatchObject({
      kind: 'quality_gate',
      gate: {
        config: {
          schema: {
            required: ['summary'],
          },
        },
      },
    });

    applied.appliedAt.setUTCFullYear(2031);
    applied.signalIds.push('workflow.feedback_resolution_rate');
    if (applied.target.kind === 'quality_gate') {
      ((applied.target.gate.config.schema as { required: string[] }).required).push('title');
    }
    applied.rollbackSnapshot.agentSnapshot?.scope.push('mutated-scope');

    const nextApplied = plan.withRollback({ agentSnapshot: agent });
    expect(nextApplied.appliedAt.toISOString()).toBe('2026-06-29T00:00:00.000Z');
    expect(nextApplied.signalIds).toEqual(['workflow.needs_review_ratio']);
    expect(nextApplied.target).toMatchObject({
      kind: 'quality_gate',
      gate: {
        config: {
          schema: {
            required: ['summary'],
          },
        },
      },
    });
    expect(nextApplied.rollbackSnapshot.agentSnapshot?.scope).toEqual([]);
  });

  it('lets the apply improvement use-case persist the planned workflow change', () => {
    const proposal: ImprovementProposal = {
      id: 'proposal-apply',
      signalIds: ['workflow.feedback_resolution_rate'],
      target: {
        kind: 'workflow_spec',
        declarationId: 'flow-apply',
        field: 'trigger',
        current: 'approved_event_only',
        suggested: 'approval_required',
        rationale: 'Approval improves feedback resolution.',
      },
      confidence: 75,
      status: 'pending',
    };
    let profile: WorkflowQualityProfile = {
      id: 'quality-flow-apply',
      declarationId: 'flow-apply',
      observations: [],
      signals: [],
      gates: [],
      proposals: [proposal],
    };
    let declaration: WorkflowDeclaration = flowDeclared('flow-apply', 'planner', 'reviewer', {
      trigger: 'on output',
      content: 'selected context',
      reviewGate: 'review',
      conflictRule: 'ask operator',
    });
    let dashboard: HarnessQualityDashboard = {
      id: 'dashboard',
      heatmap: {
        computedAt: new Date('2026-06-29T00:00:00.000Z'),
        modules: [],
        hottestModule: 'WORKFLOW',
        criticalSignals: [],
      },
      recentImprovements: [],
      pendingProposals: [proposal],
      urgentSignals: [],
      lastAssessedAt: new Date('2026-06-29T00:00:00.000Z'),
    };
    const events: unknown[] = [];

    const outcome = createApplyImprovementUseCase(
      {
        findByDeclaration: () => profile,
        findAll: () => [profile],
        save: next => { profile = next; },
      },
      {
        find: () => dashboard,
        save: next => { dashboard = next; },
      },
      {
        findById: () => undefined,
        findByTier: () => [],
        findByBaseAgent: () => [],
        save: () => undefined,
      },
      {
        findById: id => id === declaration.id ? declaration : undefined,
        findAll: () => [declaration],
        save: next => { declaration = next; },
      },
      {
        publish: event => { events.push(event); },
      },
    ).conduct({ proposalId: proposal.id });

    expect(outcome.appliedImprovementId).toMatch(/^applied-proposal-apply-/);
    expect(declaration.spec.trigger).toBe('approval_required');
    expect(profile.proposals[0]?.status).toBe('accepted');
    expect(dashboard.recentImprovements[0]).toMatchObject({
      proposalId: proposal.id,
      changeDescription: '[flow-apply] spec.trigger: approved_event_only -> approval_required',
      rollbackSnapshot: {
        declarationSnapshot: expect.objectContaining({ id: 'flow-apply' }),
      },
    });
    expect(events).toEqual([expect.objectContaining({
      kind: 'WorkflowDeclarationImproved',
      declarationId: 'flow-apply',
    })]);
  });

  it('lets the rollback improvement use-case restore snapshots and reject the applied proposal', () => {
    const proposal: ImprovementProposal = {
      id: 'proposal-rollback',
      signalIds: ['workflow.avg_prompt_runs_per_step'],
      target: {
        kind: 'agent_instruction',
        agentId: 'agent-rollback',
        appendix: 'Temporary instruction.',
        rationale: 'Try a safer instruction.',
      },
      confidence: 90,
      status: 'accepted',
    };
    const originalAgent = {
      ...agentDefined('agent-rollback', 'team', 'Rollback Agent', 'build'),
      instructions: 'Original instruction.',
    };
    let currentAgent = { ...originalAgent, instructions: 'Original instruction.\nTemporary instruction.' };
    let profile: WorkflowQualityProfile = {
      id: 'quality-rollback',
      declarationId: 'flow-rollback',
      observations: [],
      signals: [],
      gates: [],
      proposals: [proposal],
    };
    const applied = AppliedImprovementPlan.fromAccepted({
      proposal,
      appliedAt: new Date('2026-06-29T00:00:00.000Z'),
    }).withRollback({ agentSnapshot: originalAgent });
    const dashboard: HarnessQualityDashboard = {
      id: 'dashboard',
      heatmap: {
        computedAt: new Date('2026-06-29T00:00:00.000Z'),
        modules: [],
        hottestModule: 'WORKFLOW',
        criticalSignals: [],
      },
      recentImprovements: [applied],
      pendingProposals: [],
      urgentSignals: [],
      lastAssessedAt: new Date('2026-06-29T00:00:00.000Z'),
    };

    const outcome = createRollbackImprovementUseCase(
      { find: () => dashboard, save: () => undefined },
      {
        findByDeclaration: () => profile,
        findAll: () => [profile],
        save: next => { profile = next; },
      },
      {
        findById: () => currentAgent,
        findByTier: () => [],
        findByBaseAgent: () => [],
        save: next => { currentAgent = next; },
      },
      {
        findById: () => undefined,
        findAll: () => [],
        save: () => undefined,
      },
    ).conduct({ appliedImprovementId: applied.id });

    expect(outcome).toEqual({ rolledBack: true });
    expect(currentAgent.instructions).toBe('Original instruction.');
    expect(profile.proposals[0]?.status).toBe('rejected');
  });
});
