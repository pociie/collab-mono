import { describe, expect, it } from 'vitest';
import {
  DynamicAgentToolAllowance,
  DynamicWorkflowAgentCandidateRoster,
  DynamicWorkflowAgentCapabilityCatalog,
  DynamicWorkflowPlanMaterialization,
  DynamicWorkflowPlanValidation,
  DynamicWorkflowPreparationMaterial,
  DynamicWorkflowPreparationRefs,
  MaterializationReadiness,
  MaterializedWorkflowOverview,
  type DynamicAgentToolAllowanceSnapshot,
  type MaterializedWorkflowOverviewSnapshot,
} from './dynamic-workflow-materialization.js';

const plan = () => ({
  id: 'dynwf-1',
  decision: 'create_dynamic_agents',
  nodes: [
    {
      nodeId: 'risk',
      agentId: 'risk-reviewer',
      tier: 'team' as const,
      role: 'risk_reviewer',
      purpose: 'Review implementation risk.',
      source: 'registered-agent' as const,
      requiredContextKinds: ['workspace_file'],
      expectedOutput: 'risk_review' as const,
    },
    {
      nodeId: 'test',
      tier: 'dynamic' as const,
      role: 'test_planner',
      purpose: 'Plan verification.',
      source: 'ai-generated' as const,
      requiredContextKinds: ['git_diff'],
      expectedOutput: 'test_plan' as const,
    },
  ],
  edges: [
    {
      fromNodeId: 'risk',
      toNodeId: 'test',
      handoffStrategy: 'selected_context' as const,
      reason: 'Risk review informs verification.',
    },
  ],
  policy: {
    spawnBudget: 3,
    requiresApproval: false,
  },
});

describe('DynamicWorkflow materialization domain', () => {
  it('derives dynamic workflow preparation refs from a source runtime preparation id', () => {
    const refs = DynamicWorkflowPreparationRefs.fromSource({
      sourceId: ' prepare-1 ',
    });

    expect(refs.planId()).toBe('prepare-1-dynwf');
    expect(refs.materializationId()).toBe('prepare-1-dynwfmat');
    expect(() => DynamicWorkflowPreparationRefs.fromSource({ sourceId: ' ' })).toThrow(
      'Dynamic workflow preparation source id is required.',
    );
  });

  it('projects agent capability cards from candidate scope', () => {
    const cards = DynamicWorkflowAgentCapabilityCatalog.fromCandidates([
      { id: 'front', scope: ['front', 'test'], skills: ['react'] },
      { id: '', scope: ['ignored'] },
    ]);

    expect(cards).toEqual([
      expect.objectContaining({
        id: 'front',
        name: 'front',
        tier: 'team',
        outputKinds: expect.arrayContaining([
          'workspace_edit_plan',
          'design_feedback',
          'test_plan',
        ]),
        skills: ['react'],
      }),
    ]);
  });

  it('preserves artifact capability references for dynamic workflow planning without granting runtime access', () => {
    const roster = DynamicWorkflowAgentCandidateRoster.fromCandidates([
      {
        id: 'front',
        scope: ['front'],
        skills: ['react'],
        skillRefs: [
          {
            name: 'react',
            packageRef:
              'file://artifacts/agent-loop/design/frontend-design-source/skill/frontend-design-source-loop-operation',
            descriptorPath:
              'artifacts/agent-loop/design/frontend-design-source/skill/frontend-design-source-loop-operation/SKILL.md',
            selection: {
              workAreas: ['ui'],
              loadMode: 'descriptor',
            },
          },
        ],
        mcpRefs: [
          {
            name: 'docs',
            serverName: 'docs',
            args: ['--readonly'],
            capabilitySnapshot: {
              tools: ['search_docs'],
              resources: [],
              prompts: [],
            },
          },
        ],
        assistantHookRefs: [
          {
            name: 'review',
            path: 'artifacts/agent-loop/assessment/engineering-evaluation/engineering-evaluation-governance.md',
            trigger: 'workflow_event',
          },
        ],
      },
    ]);

    const candidates = roster.candidates();
    (candidates[0]?.skillRefs?.[0]?.selection?.workAreas as string[]).push('mutated-area');
    (candidates[0]?.mcpRefs?.[0]?.capabilitySnapshot?.tools as string[]).push('mutated-tool');

    expect(roster.candidates()[0]).toMatchObject({
      id: 'front',
      skillRefs: [
        {
          name: 'react',
          packageRef:
            'file://artifacts/agent-loop/design/frontend-design-source/skill/frontend-design-source-loop-operation',
          selection: {
            workAreas: ['ui'],
          },
        },
      ],
      mcpRefs: [
        {
          name: 'docs',
          args: ['--readonly'],
          capabilitySnapshot: {
            tools: ['search_docs'],
          },
        },
      ],
      assistantHookRefs: [
        {
          name: 'review',
          path: 'artifacts/agent-loop/assessment/engineering-evaluation/engineering-evaluation-governance.md',
        },
      ],
    });
    expect(roster.capabilityCards()[0]).toMatchObject({
      id: 'front',
      skills: ['react'],
      skillRefs: [
        {
          packageRef:
            'file://artifacts/agent-loop/design/frontend-design-source/skill/frontend-design-source-loop-operation',
        },
      ],
      mcpRefs: [
        {
          capabilitySnapshot: {
            tools: ['search_docs'],
          },
        },
      ],
      assistantHookRefs: [
        {
          trigger: 'workflow_event',
        },
      ],
    });
  });

  it('treats missing agent candidates as an empty capability catalog', () => {
    expect(DynamicWorkflowAgentCapabilityCatalog.fromCandidates()).toEqual([]);
  });

  it('treats missing dynamic workflow agent candidates as an empty roster', () => {
    expect(DynamicWorkflowAgentCandidateRoster.fromCandidates().empty()).toBe(true);
    expect(DynamicWorkflowAgentCandidateRoster.fromCandidates().candidates()).toEqual([]);

    const candidates = [
      {
        id: 'risk',
        scope: ['risk'],
        skills: ['review'],
      },
    ];
    const roster = DynamicWorkflowAgentCandidateRoster.fromCandidates(candidates);
    candidates[0] = {
      id: 'mutated',
      scope: [],
      skills: [],
    };
    const firstRead = roster.candidates();
    (firstRead[0]?.scope as string[]).push('mutated-read');

    expect(roster.empty()).toBe(false);
    expect(roster.candidates()).toEqual([
      {
        id: 'risk',
        scope: ['risk'],
        skills: ['review'],
      },
    ]);
    expect(roster.capabilityCards()).toEqual([
      expect.objectContaining({
        id: 'risk',
        scope: ['risk'],
        skills: ['review'],
        outputKinds: ['risk_review'],
      }),
    ]);
  });

  it('collects dynamic workflow preparation material from source and candidates', () => {
    const candidates = [
      {
        id: 'risk',
        scope: ['risk'],
        skills: ['review'],
      },
    ];
    const material = DynamicWorkflowPreparationMaterial.from({
      sourceId: ' prepare-1 ',
      agentCandidates: candidates,
    });

    candidates[0] = {
      id: 'mutated',
      scope: [],
      skills: [],
    };
    const firstRead = material.candidates();
    (firstRead[0]?.scope as string[]).push('mutated-read');
    const planningRead = material.planningCandidates();
    (planningRead[0]?.scope as string[]).push('mutated-planning-read');
    const materializationCards = material.materializationCapabilityCards();
    (materializationCards[0]?.scope as string[]).push('mutated-materialization-read');

    expect(material.planId()).toBe('prepare-1-dynwf');
    expect(material.planningId()).toBe('prepare-1-dynwf');
    expect(material.materializationId()).toBe('prepare-1-dynwfmat');
    expect(material.hasCandidates()).toBe(true);
    expect(material.candidates()).toEqual([
      {
        id: 'risk',
        scope: ['risk'],
        skills: ['review'],
      },
    ]);
    expect(material.planningCandidates()).toEqual([
      {
        id: 'risk',
        scope: ['risk'],
        skills: ['review'],
      },
    ]);
    expect(material.capabilityCards()).toEqual([
      expect.objectContaining({
        id: 'risk',
        scope: ['risk'],
        skills: ['review'],
        outputKinds: ['risk_review'],
      }),
    ]);
    expect(material.planningCapabilityCards()).toEqual([
      expect.objectContaining({
        id: 'risk',
        scope: ['risk'],
        skills: ['review'],
        outputKinds: ['risk_review'],
      }),
    ]);
    expect(material.materializationCapabilityCards()).toEqual([
      expect.objectContaining({
        id: 'risk',
        scope: ['risk'],
        skills: ['review'],
        outputKinds: ['risk_review'],
      }),
    ]);
  });

  it('validates workflow nodes and materializes safe dynamic agent descriptors', () => {
    const availableAgents = DynamicWorkflowAgentCapabilityCatalog.fromCandidates([
      { id: 'risk-reviewer', name: 'Risk Reviewer', scope: ['risk'] },
    ]);
    const validationOutcome = DynamicWorkflowPlanValidation.outcome({
      plan: plan(),
      availableAgents,
    });
    const validation = validationOutcome.report();
    const materialized = DynamicWorkflowPlanMaterialization.materialize({
      id: 'mat-1',
      plan: plan(),
      userInstruction: 'Implement and verify the change.',
      toolLoads: [
        { capability: 'workspace.edit', status: 'selected' },
        { capability: 'web.fetch', status: 'selected' },
        { capability: 'shell.command', status: 'allowed' },
      ],
      availableAgents,
      validation,
    });

    expect(validation).toMatchObject({
      status: 'valid',
      acceptedNodeIds: ['risk', 'test'],
    });
    expect(validationOutcome.status()).toBe('valid');
    expect(validationOutcome.blocked()).toBe(false);
    expect(validationOutcome.warning()).toBe(false);
    expect(validationOutcome.findingCount()).toBe(0);
    expect(validationOutcome.acceptedNodeIds()).toEqual(['risk', 'test']);
    expect(validationOutcome.readiness().canMaterialize()).toBe(true);
    expect(
      DynamicWorkflowPlanValidation.evaluate({
        plan: plan(),
        availableAgents,
      }),
    ).toEqual(validation);
    expect(materialized).toMatchObject({
      status: 'materialized',
      nodes: expect.arrayContaining([
        expect.objectContaining({ agentId: 'risk-reviewer', label: 'Risk Reviewer' }),
        expect.objectContaining({
          tier: 'dynamic',
          dynamicAgent: expect.objectContaining({
            id: 'dynamic-dynwf-1-test_planner',
            allowedTools: ['web.fetch'],
            deniedCapabilities: expect.arrayContaining(['workspace.edit', 'shell.command']),
          }),
        }),
      ]),
    });
  });

  it('blocks invalid dynamic nodes and dangling edges', () => {
    const invalidPlan = {
      ...plan(),
      nodes: [
        {
          ...plan().nodes[1],
          agentId: 'should-not-exist',
        },
      ],
      edges: [
        {
          fromNodeId: 'missing',
          toNodeId: 'test',
          handoffStrategy: 'selected_context' as const,
          reason: 'dangling',
        },
      ],
      policy: {
        spawnBudget: 1,
        requiresApproval: true,
      },
    };

    const report = DynamicWorkflowPlanValidation.evaluate({
      plan: invalidPlan,
      availableAgents: [],
    });

    expect(report.status).toBe('blocked');
    expect(report.findings.map(finding => finding.code)).toEqual(
      expect.arrayContaining(['invalid_dynamic_agent', 'dangling_edge', 'approval_required']),
    );
    expect(report.blockedNodeIds).toEqual(['test']);
  });

  it('exposes materialization readiness as a reusable domain value object', () => {
    const availableAgents = DynamicWorkflowAgentCapabilityCatalog.fromCandidates([
      { id: 'risk-reviewer', name: 'Risk Reviewer', scope: ['risk'] },
    ]);
    const approvalPlan = {
      ...plan(),
      policy: {
        spawnBudget: 3,
        requiresApproval: true,
      },
    };

    const report = DynamicWorkflowPlanValidation.evaluate({
      plan: approvalPlan,
      availableAgents,
    });
    const readiness = MaterializationReadiness.from(report);

    expect(readiness.canMaterialize()).toBe(true);
    expect(readiness.requiresApproval()).toBe(true);
    expect(readiness.materializedStatus()).toBe('materialized');
    expect(readiness.acceptedNodeIds()).toEqual(['risk', 'test']);
    expect(readiness.snapshot()).toMatchObject({
      canMaterialize: true,
      requiresApproval: true,
      status: 'warning',
      acceptedNodeIds: ['risk', 'test'],
      blockedNodeIds: [],
    });
  });

  it('describes dynamic agent tool allowance as a reusable value object', () => {
    const allowance = DynamicAgentToolAllowance.from({
      expectedOutput: 'workspace_edit_plan',
      toolLoads: [
        { capability: 'workspace.edit', status: 'selected' },
        { capability: 'web.fetch', status: 'selected' },
        { capability: 'shell.command', status: 'allowed' },
        { capability: 'docs.search', status: 'loaded' },
        { capability: 'ignored.tool', status: 'available' },
      ],
    });
    const snapshot = allowance.snapshot() as DynamicAgentToolAllowanceMutableSnapshot;

    expect(allowance.expectedOutput()).toBe('workspace_edit_plan');
    expect(allowance.selectedTools()).toEqual(['web.fetch', 'docs.search']);
    expect(allowance.allowedTools()).toEqual([
      'web.fetch',
      'docs.search',
      'workspace.edit.proposal',
    ]);
    expect(allowance.deniedCapabilities()).toEqual(
      expect.arrayContaining(['workspace.edit', 'shell.command']),
    );

    snapshot.selectedTools.push('mutated-selected');
    snapshot.allowedTools.push('mutated-allowed');
    snapshot.deniedCapabilities.length = 0;

    expect(allowance.selectedTools()).toEqual(['web.fetch', 'docs.search']);
    expect(allowance.allowedTools()).toEqual([
      'web.fetch',
      'docs.search',
      'workspace.edit.proposal',
    ]);
    expect(allowance.deniedCapabilities()).toEqual(
      expect.arrayContaining(['workspace.edit', 'shell.command']),
    );
  });

  it('describes materialized workflow overview as a reusable value object', () => {
    const availableAgents = DynamicWorkflowAgentCapabilityCatalog.fromCandidates([
      { id: 'risk-reviewer', name: 'Risk Reviewer', scope: ['risk'] },
    ]);
    const validation = DynamicWorkflowPlanValidation.evaluate({
      plan: plan(),
      availableAgents,
    });
    const materialized = DynamicWorkflowPlanMaterialization.materialize({
      id: 'mat-1',
      plan: plan(),
      userInstruction: 'Implement and verify the change.',
      toolLoads: [{ capability: 'web.fetch', status: 'selected' }],
      availableAgents,
      validation,
    });

    const overview = MaterializedWorkflowOverview.from(materialized);
    const snapshot = overview.snapshot() as MaterializedWorkflowOverviewMutableSnapshot;

    expect(overview.id()).toBe('mat-1');
    expect(overview.workflowPlanId()).toBe('dynwf-1');
    expect(overview.status()).toBe('materialized');
    expect(overview.materialized()).toBe(true);
    expect(overview.blocked()).toBe(false);
    expect(overview.nodeCount()).toBe(2);
    expect(overview.edgeCount()).toBe(1);
    expect(overview.dynamicNodeCount()).toBe(1);
    expect(overview.registeredNodeCount()).toBe(1);
    expect(overview.validationStatus()).toBe('valid');
    expect(overview.findingCount()).toBe(0);
    expect(overview.nodeIds()).toEqual(['risk', 'test']);
    expect(overview.dynamicAgentIds()).toEqual(['dynamic-dynwf-1-test_planner']);

    snapshot.nodeIds.push('mutated-node');
    snapshot.dynamicAgentIds.push('mutated-agent');

    expect(overview.nodeIds()).toEqual(['risk', 'test']);
    expect(overview.dynamicAgentIds()).toEqual(['dynamic-dynwf-1-test_planner']);
  });
});

type DynamicAgentToolAllowanceMutableSnapshot = DynamicAgentToolAllowanceSnapshot & {
  selectedTools: string[];
  allowedTools: string[];
  deniedCapabilities: string[];
};

type MaterializedWorkflowOverviewMutableSnapshot = MaterializedWorkflowOverviewSnapshot & {
  nodeIds: string[];
  dynamicAgentIds: string[];
};
