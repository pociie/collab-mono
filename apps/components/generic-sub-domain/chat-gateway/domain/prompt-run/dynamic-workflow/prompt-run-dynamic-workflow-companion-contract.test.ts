import { describe, expect, it } from 'vitest';
import {
  PromptRunDynamicWorkflowCompanionContract,
  PromptRunDynamicWorkflowCompanionRunSettlement,
  PromptRunDynamicWorkflowCompanionTurnProjection,
  PromptRunDynamicWorkflowContextReference,
  PromptRunDynamicWorkflowPreparationReadiness,
  PromptRunDynamicWorkflowPrimaryOutput,
} from '../index.js';
import type {
  PromptRunDynamicWorkflowCompanionRunPlan,
  PromptRunDynamicWorkflowPreparation,
  PromptRunDynamicWorkflowPreparationAttempt,
  PromptRunDynamicWorkflowPrimaryRun,
} from '../index.js';

function primaryRun(): PromptRunDynamicWorkflowPrimaryRun {
  return {
    id: 'sub-primary',
    label: 'Primary',
    instruction: 'Create implementation plan',
    output: {
      summary: 'Plan ready',
      data: { files: ['src/app.ts'] },
    },
  };
}

function runPlan(): PromptRunDynamicWorkflowCompanionRunPlan {
  return {
    nodeId: 'node-review',
    label: 'Reviewer',
    purpose: '[Dynamic workflow] review implementation plan',
    instruction: 'Review the plan',
    expectedOutput: 'text',
    handoff: {
      incomingEdges: [{ handoffStrategy: 'selected_context' }],
      package: {
        id: 'handoff-1',
        status: 'needs_approval',
        selectedCapabilities: {
          skills: ['review'],
          mcps: ['filesystem'],
          assistantHooks: ['before_response'],
          runtimePolicyHooks: ['before_tool_use'],
        },
      },
    },
    contextAssembly: {
      requiredContextKinds: ['workspace_file'],
      contextCount: 2,
    },
    preparedOutput: {
      summary: 'reviewer prepared',
      content: 'Reviewer companion run prepared',
      data: {
        scaffoldOnly: true,
        workflowPlanId: 'plan-1',
        materializedWorkflowId: 'workflow-1',
        nodeId: 'node-review',
        expectedOutput: 'text',
      },
    },
  };
}

function preparation(): PromptRunDynamicWorkflowPreparation {
  return {
    id: 'dynexec-1',
    workflowPlanId: 'plan-1',
    materializedWorkflowId: 'workflow-1',
    companionRunPlans: [runPlan()],
  };
}

function preparationAttempt(
  status: PromptRunDynamicWorkflowPreparationAttempt['status'] = 'prepared',
): PromptRunDynamicWorkflowPreparationAttempt {
  return {
    ...preparation(),
    status,
  };
}

describe('PromptRunDynamicWorkflowContextReference', () => {
  it('converts chat context refs into dynamic workflow context seeds', () => {
    expect(
      PromptRunDynamicWorkflowContextReference.from({
        kind: 'mission_doc',
        id: 'mission-1',
        label: 'Mission',
        excerpt: 'Build safely',
        body: 'Detailed mission',
      }).contextSeed(),
    ).toEqual({
      kind: 'mission_doc',
      label: 'Mission',
      path: undefined,
      excerpt: 'Build safely',
      content: 'Detailed mission',
      required: false,
    });
  });
});

describe('PromptRunDynamicWorkflowPrimaryOutput', () => {
  it('projects the primary run output as reusable companion context', () => {
    const output = PromptRunDynamicWorkflowPrimaryOutput.from(primaryRun());

    expect(output.runtimeSummary()).toEqual({
      runId: 'sub-primary',
      label: 'Primary',
      instruction: 'Create implementation plan',
      outputSummary: 'Plan ready',
      outputContent: '{"files":["src/app.ts"]}',
    });
    expect(output.contextRef()).toEqual({
      kind: 'sub_agent_run',
      runId: 'sub-primary',
      label: 'Primary output',
      excerpt: 'Plan ready',
      instruction: 'Create implementation plan',
      outputContent: '{"files":["src/app.ts"]}',
    });
  });
});

describe('PromptRunDynamicWorkflowCompanionContract', () => {
  it('exposes prepared dynamic workflow execution material only when preparation is ready', () => {
    expect(
      PromptRunDynamicWorkflowPreparationReadiness.from(
        preparationAttempt('prepared'),
      ).preparationStep(),
    ).toEqual({
      kind: 'prepared',
      preparation: preparation(),
    });
    expect(
      PromptRunDynamicWorkflowPreparationReadiness.from(
        preparationAttempt('prepared'),
      ).preparedWorkflow(),
    ).toEqual(preparation());

    expect(
      PromptRunDynamicWorkflowPreparationReadiness.from(
        preparationAttempt('skipped'),
      ).preparationStep(),
    ).toEqual({
      kind: 'skipped',
      status: 'skipped',
    });
    expect(
      PromptRunDynamicWorkflowPreparationReadiness.from(
        preparationAttempt('skipped'),
      ).preparedWorkflow(),
    ).toBeUndefined();
  });

  it('builds companion run contract, manifest, traces, and output patch from the run plan', () => {
    const plan = runPlan();
    const contract = PromptRunDynamicWorkflowCompanionContract.from({
      preparation: preparation(),
      primaryRun: primaryRun(),
      contextRefs: [
        {
          kind: 'workspace_file',
          path: 'src/app.ts',
          name: 'app.ts',
          content: 'export {}',
        },
      ],
      providerId: 'codex',
      model: 'gpt-5.5',
    }).companionRunContract({
      ...plan,
      providerId: 'goal-provider',
      model: 'goal-model',
      dynamicAgent: {
        runtimeSkills: [
          {
            id: 'goal-skill-1',
            name: 'mission-goal-1',
            source: 'mission_goal_runtime',
            description: 'Complete goal 1',
            knowledgeRefs: [
              'artifacts/loop-architecture/components/execution-routing/pre-route-workflow-resolution.md',
            ],
          },
        ],
      },
    });

    expect(contract.contextRefs).toHaveLength(3);
    expect(contract.contextRefs).toContainEqual({
      kind: 'workspace_file',
      path: 'artifacts/loop-architecture/components/execution-routing/pre-route-workflow-resolution.md',
      name: 'pre-route-workflow-resolution.md',
    });
    expect(contract.manifest).toMatchObject({
      providerId: 'goal-provider',
      model: 'goal-model',
      skills: [
        {
          name: 'mission-goal-1',
          source: 'mission_goal_runtime',
          packageRef: 'goal-skill-1',
          loadMode: 'run_private',
        },
      ],
      handoffPackage: { id: 'handoff-1', status: 'needs_approval' },
      assembly: {
        planId: 'dynexec-1',
        handoffPackageId: 'handoff-1',
        handoffStatus: 'needs_approval',
        selectedSkillNames: ['review'],
        requiredApprovals: ['handoff.start'],
      },
    });
    expect(contract.handoffTrace).toMatchObject({
      runKind: 'sub_agent',
      type: 'handoff',
      status: 'success',
      summary: 'Primary -> Reviewer · selected_context',
    });
    expect(contract.contextAssemblyTrace).toMatchObject({
      type: 'context_assembly',
      summary: 'dynamic workflow context 2개 · expected text',
    });
    expect(contract.outputPatch).toEqual({
      status: 'completed',
      output: {
        kind: 'text',
        summary: 'reviewer prepared',
        content: 'Reviewer companion run prepared',
        data: {
          scaffoldOnly: true,
          workflowPlanId: 'plan-1',
          materializedWorkflowId: 'workflow-1',
          nodeId: 'node-review',
          expectedOutput: 'text',
        },
      },
    });
  });

  it('summarizes orchestrator materialization after companion runs are created', () => {
    const summary = PromptRunDynamicWorkflowCompanionContract.from({
      preparation: preparation(),
      primaryRun: primaryRun(),
      contextRefs: [],
    }).materializationSummary({
      orchestratorRunId: 'orch-1',
      companionRunIds: ['sub-review'],
    });

    expect(summary.trace).toMatchObject({
      runId: 'orch-1',
      runKind: 'orchestrator',
      type: 'dynamic_workflow_plan',
      status: 'success',
      summary: 'dynamic workflow companion run 1개를 materialize했습니다.',
      detail: {
        workflowPlanId: 'plan-1',
        materializedWorkflowId: 'workflow-1',
        companionRunIds: ['sub-review'],
        handoffPackageIds: ['handoff-1'],
      },
    });
  });

  it('settles created companion run effects around the assigned run identity', () => {
    const contract = PromptRunDynamicWorkflowCompanionContract.from({
      preparation: preparation(),
      primaryRun: primaryRun(),
      contextRefs: [],
      providerId: 'codex',
      model: 'gpt-5.5',
    }).companionRunContract(runPlan());

    const settlement = PromptRunDynamicWorkflowCompanionRunSettlement.from({
      contract,
      companionRunId: 'sub-review',
      completedAt: 12345,
    });

    expect(settlement.runDraft()).toMatchObject({
      label: 'Reviewer',
      purpose: '[Dynamic workflow] review implementation plan',
      instruction: 'Review the plan',
    });
    expect(settlement.manifestSnapshot()).toMatchObject({
      id: 'manifest-sub-review',
      runId: 'sub-review',
      providerId: 'codex',
      model: 'gpt-5.5',
      handoffPackage: { id: 'handoff-1' },
    });
    expect(settlement.traces()).toEqual([
      expect.objectContaining({ runId: 'sub-review', type: 'handoff' }),
      expect.objectContaining({ runId: 'sub-review', type: 'context_assembly' }),
      expect.objectContaining({ runId: 'sub-review', type: 'output_created' }),
    ]);
    expect(settlement.outputPatch()).toMatchObject({
      status: 'completed',
      completedAt: 12345,
      manifestSnapshotId: 'manifest-sub-review',
      output: {
        summary: 'reviewer prepared',
      },
    });
  });
});

describe('PromptRunDynamicWorkflowCompanionTurnProjection', () => {
  it('projects a prepared companion run into agent-runtime turn input material', () => {
    const projection = PromptRunDynamicWorkflowCompanionTurnProjection.from({
      id: 'sub-review',
      label: 'Reviewer',
      purpose: '검토',
      instruction: '리스크를 검토해줘.',
      model: 'gpt-test',
      contextRefs: [
        {
          kind: 'workspace_file',
          path: 'src/app.ts',
          name: 'app.ts',
          content: 'export {}',
        },
        {
          kind: 'sub_agent_run',
          runId: 'sub-primary',
          label: 'Primary output',
          excerpt: 'Plan ready',
          outputContent: 'Detailed plan',
        },
      ],
      output: {
        data: {
          expectedOutput: 'risk_review',
          dynamicAgent: {
            id: 'dynamic-reviewer',
            role: 'reviewer',
          },
        },
      },
    }).snapshot();

    expect(projection.companion).toMatchObject({
      runId: 'sub-review',
      label: 'Reviewer',
      expectedOutput: 'risk_review',
      dynamicAgent: { id: 'dynamic-reviewer' },
    });
    expect(projection.context).toEqual([
      {
        kind: 'workspace_file',
        label: 'app.ts',
        path: 'src/app.ts',
        excerpt: undefined,
        content: 'export {}',
      },
      {
        kind: 'sub_agent_run',
        label: 'Primary output',
        path: undefined,
        excerpt: 'Plan ready',
        content: 'Detailed plan',
      },
    ]);
    expect(projection.model).toBe('gpt-test');
    expect(projection.outputData).toMatchObject({
      expectedOutput: 'risk_review',
      dynamicAgent: { role: 'reviewer' },
    });
  });
});
