import { describe, expect, it } from 'vitest';
import {
  DynamicWorkflowExecutionPreparationPlan,
  type DynamicWorkflowCompanionRunPlan,
  type DynamicWorkflowCompanionRunPlanSetSnapshot,
  type DynamicWorkflowContextSeed,
  type DynamicWorkflowPreparedExecutionStateSnapshot,
  type MaterializedDynamicWorkflowPlan,
} from './index.js';

const workflow: MaterializedDynamicWorkflowPlan = {
  id: 'materialized-1',
  workflowPlanId: 'workflow-plan-1',
  status: 'materialized',
  validation: {
    status: 'valid',
    findings: [],
    acceptedNodeIds: ['node-primary', 'node-risk'],
    blockedNodeIds: [],
  },
  nodes: [
    {
      nodeId: 'node-primary',
      tier: 'team',
      role: 'primary',
      label: 'Primary',
      purpose: 'answer',
      instruction: 'answer',
      expectedOutput: 'final_answer',
      requiredContextKinds: [],
      source: 'registered-agent',
      agentId: 'assistant',
    },
    {
      nodeId: 'node-risk',
      tier: 'dynamic',
      role: 'risk_reviewer',
      label: 'Risk Reviewer',
      purpose: 'review risk',
      instruction: 'review the proposed change',
      expectedOutput: 'risk_review',
      requiredContextKinds: ['primary_output'],
      source: 'ai-generated',
      dynamicAgent: {
        id: 'dyn-risk',
        role: 'risk_reviewer',
        purpose: 'review risk',
        instructions: 'review',
        outputContract: 'risk_review',
        allowedContextKinds: ['primary_output'],
        allowedTools: ['read_file'],
        deniedCapabilities: ['workspace.edit'],
        ttl: 'run',
      },
    },
  ],
  edges: [
    {
      fromNodeId: 'node-primary',
      toNodeId: 'node-risk',
      handoffStrategy: 'output_summary',
      reason: 'risk review needs primary output',
    },
  ],
};

describe('DynamicWorkflowExecutionPreparationPlan', () => {
  it('skips blocked Mission Goal companions without throwing away the primary response', () => {
    const missionContext = {
      schema: 'collab.mission-goal-execution.v1',
      mission: { id: 'mission-weather', title: 'Weather report' },
      goals: [
        {
          id: 'goal-scope',
          title: 'Confirm scope',
          category: 'planning',
          status: 'planned',
          settled: false,
          agent: { id: 'unresolved-agent-goal-scope', role: 'spec', instructions: '' },
          dependsOn: [],
          effectClaims: [{ resource: 'work-area:spec', mode: 'write' }],
          requiresApproval: false,
          validationStatus: 'blocked',
        },
      ],
    };
    const plan = DynamicWorkflowExecutionPreparationPlan.from({
      id: 'prep-blocked-mission',
      requestRefId: 'request-hello',
      route: 'model_response',
      primaryRun: {
        runId: 'primary-run-hello',
        label: 'Model response',
        instruction: 'Hello',
        outputSummary: 'Response generated',
        outputContent: 'Hello!',
      },
      contextSeeds: [
        {
          kind: 'mission_doc',
          label: 'Weather mission',
          content: JSON.stringify(missionContext),
          required: true,
        },
      ],
    });

    expect(plan.readiness().snapshot()).toMatchObject({
      workflowPlanId: 'mission-goal-plan-mission-weather',
      materializedWorkflowId: 'mission-goal-workflow-mission-weather',
      workflowMaterialized: false,
      canPrepareCompanionRuns: false,
      status: 'skipped',
    });
    expect(plan.prepare()).toEqual({
      id: 'prep-blocked-mission',
      workflowPlanId: 'mission-goal-plan-mission-weather',
      materializedWorkflowId: 'mission-goal-workflow-mission-weather',
      status: 'skipped',
      companionRunPlans: [],
    });
  });

  it('describes preparation readiness as a reusable domain value object', () => {
    const preparation = DynamicWorkflowExecutionPreparationPlan.from({
      id: 'prep-1',
      requestRefId: 'req-1',
      route: 'workspace_edit_plan',
      routeProducesWorkspaceEditPlan: true,
      workflow,
      primaryRun: {
        runId: 'primary-run-1',
        label: 'Primary Agent',
        instruction: 'edit app',
      },
      contextSeeds: [],
    });

    expect(preparation.readiness().snapshot()).toEqual({
      workflowPlanId: 'workflow-plan-1',
      materializedWorkflowId: 'materialized-1',
      workflowMaterialized: true,
      companionNodeCount: 1,
      canPrepareCompanionRuns: true,
      status: 'prepared',
    });
  });

  it('prepares companion run plans with handoff packages from a materialized workflow', () => {
    const plan = DynamicWorkflowExecutionPreparationPlan.from({
      id: 'prep-1',
      requestRefId: 'req-1',
      route: 'workspace_edit_plan',
      routeProducesWorkspaceEditPlan: true,
      workflow,
      primaryRun: {
        runId: 'primary-run-1',
        label: 'Primary Agent',
        instruction: 'edit app',
        outputSummary: 'Primary summary',
        outputContent: 'Primary content',
      },
      contextSeeds: [
        {
          kind: 'workspace_directory',
          label: 'workspace',
          path: '/workspace/app',
          required: true,
        },
      ],
    });
    const preparedExecution = plan.preparedExecution();
    const prepared = preparedExecution.snapshot();

    expect(preparedExecution.prepared()).toBe(true);
    expect(preparedExecution.status()).toBe('prepared');
    expect(preparedExecution.companionRunCount()).toBe(1);
    expect(prepared).toMatchObject({
      id: 'prep-1',
      workflowPlanId: 'workflow-plan-1',
      materializedWorkflowId: 'materialized-1',
      status: 'prepared',
    });
    expect(prepared.companionRunPlans).toHaveLength(1);
    expect(prepared.companionRunPlans[0]).toMatchObject({
      nodeId: 'node-risk',
      role: 'risk_reviewer',
      purpose: '[Dynamic workflow] review risk',
      handoff: {
        upstreamRunId: 'primary-run-1',
        incomingEdges: [expect.objectContaining({ handoffStrategy: 'output_summary' })],
        package: {
          id: 'handoff-prep-1-node-risk',
          status: 'ready',
          task: {
            route: 'workspace_edit_plan',
            outputKind: 'workspace_edit_plan',
          },
        },
      },
      contextAssembly: {
        contextCount: 2,
        requiredContextKinds: ['primary_output'],
      },
      preparedOutput: {
        summary: 'risk_reviewer companion run prepared',
        data: {
          scaffoldOnly: true,
          workflowPlanId: 'workflow-plan-1',
          materializedWorkflowId: 'materialized-1',
          nodeId: 'node-risk',
          expectedOutput: 'risk_review',
        },
      },
    });
    expect(plan.prepare()).toEqual(prepared);
  });

  it('prepares companion handoff task output kind from route requirement material', () => {
    const plan = DynamicWorkflowExecutionPreparationPlan.from({
      id: 'prep-route-source',
      requestRefId: 'req-1',
      route: 'model_response',
      routeRequirement: {
        producesWorkspaceEditPlan: () => true,
      },
      routeProducesWorkspaceEditPlan: false,
      workflow,
      primaryRun: {
        runId: 'primary-run-1',
        label: 'Primary Agent',
        instruction: 'edit app',
        outputSummary: 'Primary summary',
      },
      contextSeeds: [],
    });

    expect(plan.preparedExecution().companionRunPlans()[0]?.handoff.package.task.outputKind).toBe(
      'workspace_edit_plan',
    );
  });

  it('answers prepared companion runs as a reusable value object', () => {
    const preparedExecution = DynamicWorkflowExecutionPreparationPlan.from({
      id: 'prep-1',
      requestRefId: 'req-1',
      route: 'workspace_edit_plan',
      routeProducesWorkspaceEditPlan: true,
      workflow,
      primaryRun: {
        runId: 'primary-run-1',
        label: 'Primary Agent',
        instruction: 'edit app',
        outputSummary: 'Primary summary',
      },
      contextSeeds: [],
    }).preparedExecution();

    const companionRuns = preparedExecution.companionRuns();
    const snapshot = companionRuns.snapshot() as DynamicWorkflowCompanionRunPlanSetMutableSnapshot;
    const plans =
      companionRuns.companionRunPlans() as DynamicWorkflowCompanionRunPlanSetMutableSnapshot['companionRunPlans'];

    expect(companionRuns.companionRunCount()).toBe(1);
    expect(companionRuns.nodeIds()).toEqual(['node-risk']);
    expect(companionRuns.roles()).toEqual(['risk_reviewer']);
    expect(companionRuns.dynamicAgentIds()).toEqual(['dyn-risk']);
    expect(snapshot).toMatchObject({
      companionRunCount: 1,
      nodeIds: ['node-risk'],
      roles: ['risk_reviewer'],
      dynamicAgentIds: ['dyn-risk'],
    });

    snapshot.nodeIds.push('snapshot-mutated-node');
    snapshot.roles.push('snapshot-mutated-role');
    snapshot.dynamicAgentIds.push('snapshot-mutated-agent');
    snapshot.companionRunPlans[0]?.dynamicAgent?.allowedTools.push('snapshot-mutated-tool');
    plans[0]?.dynamicAgent?.allowedTools.push('returned-mutated-tool');

    expect(companionRuns.nodeIds()).toEqual(['node-risk']);
    expect(companionRuns.roles()).toEqual(['risk_reviewer']);
    expect(companionRuns.dynamicAgentIds()).toEqual(['dyn-risk']);
    expect(companionRuns.companionRunPlans()[0]?.dynamicAgent?.allowedTools).toEqual(['read_file']);
    expect(preparedExecution.companionRunPlans()[0]?.dynamicAgent?.allowedTools).toEqual([
      'read_file',
    ]);
    expect(preparedExecution.snapshot().companionRunPlans[0]?.dynamicAgent?.allowedTools).toEqual([
      'read_file',
    ]);
  });

  it('answers prepared execution state as a reusable domain value object', () => {
    const preparedExecution = DynamicWorkflowExecutionPreparationPlan.from({
      id: 'prep-1',
      requestRefId: 'req-1',
      route: 'workspace_edit_plan',
      routeProducesWorkspaceEditPlan: true,
      workflow,
      primaryRun: {
        runId: 'primary-run-1',
        label: 'Primary Agent',
        instruction: 'edit app',
        outputSummary: 'Primary summary',
      },
      contextSeeds: [],
    }).preparedExecution();

    const state = preparedExecution.executionState();
    const snapshot = state.snapshot() as DynamicWorkflowPreparedExecutionStateMutableSnapshot;

    expect(state.id()).toBe('prep-1');
    expect(state.workflowPlanId()).toBe('workflow-plan-1');
    expect(state.materializedWorkflowId()).toBe('materialized-1');
    expect(state.status()).toBe('prepared');
    expect(state.prepared()).toBe(true);
    expect(state.skipped()).toBe(false);
    expect(state.companionRunCount()).toBe(1);
    expect(preparedExecution.prepared()).toBe(true);
    expect(preparedExecution.status()).toBe('prepared');
    expect(preparedExecution.companionRunCount()).toBe(1);

    snapshot.status = 'skipped';
    snapshot.prepared = false;
    snapshot.skipped = true;
    snapshot.companionRunCount = 0;

    expect(state.status()).toBe('prepared');
    expect(state.prepared()).toBe(true);
    expect(state.skipped()).toBe(false);
    expect(state.companionRunCount()).toBe(1);
  });

  it('skips when the workflow is missing or blocked', () => {
    const missingWorkflowPreparation = DynamicWorkflowExecutionPreparationPlan.from({
      id: 'prep-1',
      requestRefId: 'req-1',
      route: 'model_response',
      routeProducesWorkspaceEditPlan: false,
      workflow: undefined,
      primaryRun: {
        runId: 'primary-run-1',
        label: 'Primary Agent',
        instruction: 'answer',
      },
      contextSeeds: [],
    });

    expect(missingWorkflowPreparation.readiness().snapshot()).toEqual({
      workflowPlanId: '',
      materializedWorkflowId: '',
      workflowMaterialized: false,
      companionNodeCount: 0,
      canPrepareCompanionRuns: false,
      status: 'skipped',
    });
    expect(missingWorkflowPreparation.prepare()).toEqual({
      id: 'prep-1',
      workflowPlanId: '',
      materializedWorkflowId: '',
      status: 'skipped',
      companionRunPlans: [],
    });

    const blockedWorkflowPreparation = DynamicWorkflowExecutionPreparationPlan.from({
      id: 'prep-blocked',
      requestRefId: 'req-1',
      route: 'model_response',
      routeProducesWorkspaceEditPlan: false,
      workflow: {
        ...workflow,
        status: 'blocked',
      },
      primaryRun: {
        runId: 'primary-run-1',
        label: 'Primary Agent',
        instruction: 'answer',
      },
      contextSeeds: [],
    });

    expect(blockedWorkflowPreparation.readiness().snapshot()).toEqual({
      workflowPlanId: 'workflow-plan-1',
      materializedWorkflowId: 'materialized-1',
      workflowMaterialized: false,
      companionNodeCount: 0,
      canPrepareCompanionRuns: false,
      status: 'skipped',
    });
    expect(blockedWorkflowPreparation.prepare()).toEqual({
      id: 'prep-blocked',
      workflowPlanId: 'workflow-plan-1',
      materializedWorkflowId: 'materialized-1',
      status: 'skipped',
      companionRunPlans: [],
    });
  });

  it('keeps prepared execution companion plans isolated', () => {
    const preparedExecution = DynamicWorkflowExecutionPreparationPlan.from({
      id: 'prep-1',
      requestRefId: 'req-1',
      route: 'workspace_edit_plan',
      routeProducesWorkspaceEditPlan: true,
      workflow,
      primaryRun: {
        runId: 'primary-run-1',
        label: 'Primary Agent',
        instruction: 'edit app',
        outputSummary: 'Primary summary',
      },
      contextSeeds: [],
    }).preparedExecution();
    const snapshot = preparedExecution.snapshot();

    (snapshot.companionRunPlans as Array<(typeof snapshot.companionRunPlans)[number]>).push({
      ...snapshot.companionRunPlans[0]!,
      nodeId: 'mutated',
    });
    (
      snapshot.companionRunPlans[0]!.handoff.initialContext as Array<{
        kind: string;
        label: string;
      }>
    ).push({
      kind: 'mutated',
      label: 'mutated',
    });
    (snapshot.companionRunPlans[0]!.contextAssembly.requiredContextKinds as string[]).push(
      'mutated',
    );
    (snapshot.companionRunPlans[0]!.dynamicAgent!.allowedTools as string[]).push('mutated_tool');
    (
      snapshot.companionRunPlans[0]!.preparedOutput.data.dynamicAgent!
        .deniedCapabilities as string[]
    ).push('mutated_capability');

    expect(preparedExecution.companionRunCount()).toBe(1);
    expect(preparedExecution.snapshot().companionRunPlans).toHaveLength(1);
    expect(preparedExecution.snapshot().companionRunPlans[0]?.nodeId).toBe('node-risk');
    expect(preparedExecution.snapshot().companionRunPlans[0]?.handoff.initialContext).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ kind: 'mutated' })]),
    );
    expect(
      preparedExecution.snapshot().companionRunPlans[0]?.contextAssembly.requiredContextKinds,
    ).toEqual(['primary_output']);
    expect(preparedExecution.snapshot().companionRunPlans[0]?.dynamicAgent?.allowedTools).toEqual([
      'read_file',
    ]);
    expect(
      preparedExecution.snapshot().companionRunPlans[0]?.preparedOutput.data.dynamicAgent
        ?.deniedCapabilities,
    ).toEqual(['workspace.edit']);
  });

  it('owns source workflow and context material after preparation planning', () => {
    const mutableWorkflow: MaterializedDynamicWorkflowPlan = {
      ...workflow,
      nodes: workflow.nodes.map(node => ({
        ...node,
        requiredContextKinds: [...node.requiredContextKinds],
        dynamicAgent: node.dynamicAgent
          ? {
              ...node.dynamicAgent,
              allowedContextKinds: [...node.dynamicAgent.allowedContextKinds],
              allowedTools: [...node.dynamicAgent.allowedTools],
              deniedCapabilities: [...node.dynamicAgent.deniedCapabilities],
            }
          : undefined,
      })),
      edges: workflow.edges.map(edge => ({ ...edge })),
      validation: {
        ...workflow.validation,
        findings: workflow.validation.findings.map(finding => ({ ...finding })),
        acceptedNodeIds: [...workflow.validation.acceptedNodeIds],
        blockedNodeIds: [...workflow.validation.blockedNodeIds],
      },
    };
    const contextSeeds: DynamicWorkflowContextSeed[] = [
      {
        kind: 'workspace_directory',
        label: 'workspace',
        path: '/workspace/app',
        required: true,
      },
    ];
    const primaryRun = {
      runId: 'primary-run-1',
      label: 'Primary Agent',
      instruction: 'edit app',
      outputSummary: 'Primary summary',
      outputContent: 'Primary content',
    };
    const plan = DynamicWorkflowExecutionPreparationPlan.from({
      id: 'prep-1',
      requestRefId: 'req-1',
      route: 'workspace_edit_plan',
      routeProducesWorkspaceEditPlan: true,
      workflow: mutableWorkflow,
      primaryRun,
      contextSeeds,
    });

    (mutableWorkflow.nodes as Array<(typeof mutableWorkflow.nodes)[number]>).push({
      ...mutableWorkflow.nodes[1]!,
      nodeId: 'node-mutated',
      role: 'mutated',
    });
    (mutableWorkflow.nodes[1]!.requiredContextKinds as string[]).push('mutated_context');
    (mutableWorkflow.nodes[1]!.dynamicAgent!.allowedTools as string[]).push('write_file');
    (mutableWorkflow.edges as Array<(typeof mutableWorkflow.edges)[number]>).push({
      fromNodeId: 'node-primary',
      toNodeId: 'node-mutated',
      handoffStrategy: 'selected_context',
      reason: 'mutated',
    });
    (contextSeeds as Array<(typeof contextSeeds)[number]>).push({
      kind: 'mutated',
      label: 'mutated',
      required: true,
    });
    primaryRun.outputSummary = 'Mutated summary';

    const prepared = plan.prepare();

    expect(plan.readiness().snapshot().companionNodeCount).toBe(1);
    expect(prepared.companionRunPlans).toHaveLength(1);
    expect(prepared.companionRunPlans[0]?.nodeId).toBe('node-risk');
    expect(prepared.companionRunPlans[0]?.contextAssembly.requiredContextKinds).toEqual([
      'primary_output',
    ]);
    expect(prepared.companionRunPlans[0]?.dynamicAgent?.allowedTools).toEqual(['read_file']);
    expect(prepared.companionRunPlans[0]?.handoff.initialContext).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'workspace_directory', label: 'workspace' }),
        expect.objectContaining({ kind: 'sub_agent_run', excerpt: 'Primary summary' }),
      ]),
    );
    expect(prepared.companionRunPlans[0]?.handoff.initialContext).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ kind: 'mutated' })]),
    );
  });
});

type DynamicWorkflowCompanionRunPlanSetMutableSnapshot = Omit<
  DynamicWorkflowCompanionRunPlanSetSnapshot,
  'companionRunPlans' | 'nodeIds' | 'roles' | 'dynamicAgentIds'
> & {
  companionRunPlans: Array<
    DynamicWorkflowCompanionRunPlan & {
      dynamicAgent?: NonNullable<DynamicWorkflowCompanionRunPlan['dynamicAgent']> & {
        allowedTools: string[];
      };
    }
  >;
  nodeIds: string[];
  roles: string[];
  dynamicAgentIds: string[];
};

type DynamicWorkflowPreparedExecutionStateMutableSnapshot =
  DynamicWorkflowPreparedExecutionStateSnapshot & {
    status: 'prepared' | 'skipped';
    prepared: boolean;
    skipped: boolean;
    companionRunCount: number;
  };
