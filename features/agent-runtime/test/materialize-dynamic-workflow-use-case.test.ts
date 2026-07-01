import { describe, expect, it } from 'vitest';
import type { ContextAssemblyPlan } from '../application/chat-runtime-assembly.js';
import {
  createMaterializeDynamicWorkflowPlanUseCase,
  createValidateDynamicWorkflowPlanUseCase,
  DefaultDynamicWorkflowMaterializationInputAssembler,
  type DynamicWorkflowMaterializationInputAssembly,
  DynamicWorkflowMaterializationRequestMaterial,
} from '../application/use-cases/materialize-dynamic-workflow-use-case.js';
import type {
  DynamicWorkflowPlan,
  MaterializeDynamicWorkflowPlanInput,
} from '../application/ports/inbound/plan-dynamic-workflow.js';

describe('dynamic workflow materialization use-cases', () => {
  it('projects materialization requests through a reusable request material', () => {
    const validator = createValidateDynamicWorkflowPlanUseCase();
    const material = DynamicWorkflowMaterializationRequestMaterial.from({
      input: input(),
      validator,
    }).materializationInput();

    expect(material).toMatchObject({
      id: 'workflow-materialization-1',
      validation: {
        status: 'valid',
        acceptedNodeIds: ['risk', 'test'],
      },
      toolLoads: expect.arrayContaining([
        expect.objectContaining({ capability: 'workspace.edit' }),
      ]),
    });
  });

  it('validates and materializes dynamic workflow plans through application runners', () => {
    const validator = createValidateDynamicWorkflowPlanUseCase();
    const useCase = createMaterializeDynamicWorkflowPlanUseCase({ validator });

    const materialized = useCase.conduct(input());

    expect(materialized).toMatchObject({
      id: 'workflow-materialization-1',
      status: 'materialized',
      validation: {
        status: 'valid',
        acceptedNodeIds: ['risk', 'test'],
      },
      nodes: expect.arrayContaining([
        expect.objectContaining({
          nodeId: 'risk',
          agentId: 'risk-reviewer',
          tier: 'team',
        }),
        expect.objectContaining({
          nodeId: 'test',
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

  it('assembles materialization input through an injected collaborator', () => {
    const validator = createValidateDynamicWorkflowPlanUseCase();
    const received: unknown[] = [];
    const defaultAssembler = new DefaultDynamicWorkflowMaterializationInputAssembler();
    const inputAssembler: DynamicWorkflowMaterializationInputAssembly = {
      assemble(assemblyInput) {
        const material = defaultAssembler.assemble(assemblyInput);
        received.push({
          id: material.id,
          validationStatus: material.validation.status,
          acceptedNodeIds: material.validation.acceptedNodeIds,
        });
        return material;
      },
    };
    const useCase = createMaterializeDynamicWorkflowPlanUseCase({
      validator,
      inputAssembler,
    });

    const materialized = useCase.conduct(input());

    expect(materialized.status).toBe('materialized');
    expect(received).toEqual([{
      id: 'workflow-materialization-1',
      validationStatus: 'valid',
      acceptedNodeIds: ['risk', 'test'],
    }]);
  });
});

function input(): MaterializeDynamicWorkflowPlanInput {
  return {
    id: 'workflow-materialization-1',
    userInstruction: 'Implement and verify the change.',
    plan: plan(),
    availableAgents: [
      {
        id: 'risk-reviewer',
        name: 'Risk Reviewer',
        tier: 'team',
        scope: ['risk'],
        skills: [],
        mcps: [],
        assistantHooks: [],
        preferredRoutes: [],
        outputKinds: ['risk_review'],
      },
    ],
    assemblyPlan: {
      toolLoads: [
        { id: 'tool-edit', name: 'workspace edit', source: 'runtime-builtin', reason: 'edit', status: 'selected', capability: 'workspace.edit' },
        { id: 'tool-fetch', name: 'web fetch', source: 'runtime-builtin', reason: 'research', status: 'selected', capability: 'web.fetch' },
        { id: 'tool-shell', name: 'shell command', source: 'runtime-builtin', reason: 'verify', status: 'allowed', capability: 'shell.command' },
      ],
    } as unknown as ContextAssemblyPlan,
  };
}

function plan(): DynamicWorkflowPlan {
  return {
    id: 'dynwf-1',
    status: 'planned',
    trigger: 'complex_task',
    decision: 'create_dynamic_agents',
    rationale: 'Use reviewer and dynamic test planner.',
    nodes: [
      {
        nodeId: 'risk',
        agentId: 'risk-reviewer',
        tier: 'team',
        role: 'risk_reviewer',
        purpose: 'Review implementation risk.',
        source: 'registered-agent',
        requiredContextKinds: ['workspace_file'],
        expectedOutput: 'risk_review',
      },
      {
        nodeId: 'test',
        tier: 'dynamic',
        role: 'test_planner',
        purpose: 'Plan verification.',
        source: 'ai-generated',
        requiredContextKinds: ['git_diff'],
        expectedOutput: 'test_plan',
      },
    ],
    edges: [{
      fromNodeId: 'risk',
      toNodeId: 'test',
      handoffStrategy: 'selected_context',
      reason: 'Risk review informs verification.',
    }],
    rejectedOptions: [],
    policy: {
      spawnBudget: 3,
      maxParallelism: 2,
      requiresApproval: false,
    },
  };
}
