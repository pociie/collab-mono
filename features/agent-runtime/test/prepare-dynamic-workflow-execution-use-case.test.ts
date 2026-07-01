import { describe, expect, it } from 'vitest';
import {
  ChatRuntimeDynamicWorkflowExecutionRouteRequirementSource,
  createPrepareDynamicWorkflowExecutionUseCase,
  DefaultDynamicWorkflowExecutionPreparationInputAssembler,
  DynamicWorkflowExecutionPreparationInputMaterial,
  type DynamicWorkflowExecutionPreparationAssembly,
} from '../application/use-cases/prepare-dynamic-workflow-execution-use-case.js';
import type { MaterializedDynamicWorkflowPlan } from '../domain/workflow-declaration/index.js';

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
      expectedOutput: 'workspace_edit_plan',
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
  edges: [{
    fromNodeId: 'node-primary',
    toNodeId: 'node-risk',
    handoffStrategy: 'output_summary',
    reason: 'risk review needs primary output',
  }],
};

describe('createPrepareDynamicWorkflowExecutionUseCase', () => {
  it('projects route requirements through a preparation input material', () => {
    const material = DynamicWorkflowExecutionPreparationInputMaterial.from({
      id: 'prep-1',
      requestRefId: 'req-1',
      route: 'workspace_edit_plan',
      workflow,
      primaryRun: {
        runId: 'primary-run-1',
        label: 'Primary Agent',
        instruction: 'edit app',
        outputSummary: 'workspace edit plan ready',
      },
      contextSeeds: [],
    }).planInput();

    expect(material.routeRequirement?.producesWorkspaceEditPlan()).toBe(true);
  });

  it('lets preparation input material use an injected route requirement source', () => {
    const receivedRoutes: string[] = [];
    const material = DynamicWorkflowExecutionPreparationInputMaterial.from(
      {
        id: 'prep-route-source',
        requestRefId: 'req-route-source',
        route: 'status_query',
        workflow,
        primaryRun: {
          runId: 'primary-run-route-source',
          label: 'Primary Agent',
          instruction: 'status',
          outputSummary: 'status answer ready',
        },
        contextSeeds: [],
      },
      {
        requirementFor(input) {
          receivedRoutes.push(input.route);
          return new ChatRuntimeDynamicWorkflowExecutionRouteRequirementSource()
            .requirementFor({ route: 'workspace_edit_plan' });
        },
      },
    ).planInput();

    expect(receivedRoutes).toEqual(['status_query']);
    expect(material.routeRequirement?.producesWorkspaceEditPlan()).toBe(true);
  });

  it('lets the runner use an injected preparation input assembler', () => {
    const defaultAssembler = new DefaultDynamicWorkflowExecutionPreparationInputAssembler();
    const receivedIds: string[] = [];
    const preparation = createPrepareDynamicWorkflowExecutionUseCase({
      inputAssembler: {
        assemble(input) {
          receivedIds.push(input.id);
          return defaultAssembler.assemble(input);
        },
      },
    }).conduct({
      id: 'prep-input-assembler',
      requestRefId: 'req-input-assembler',
      route: 'workspace_edit_plan',
      workflow,
      primaryRun: {
        runId: 'primary-run-input-assembler',
        label: 'Primary Agent',
        instruction: 'edit app',
        outputSummary: 'workspace edit plan ready',
      },
      contextSeeds: [],
    });

    expect(receivedIds).toEqual(['prep-input-assembler']);
    expect(preparation.status).toBe('prepared');
  });

  it('lets the runner assemble prepared execution through an injected collaborator', () => {
    const received: unknown[] = [];
    const preparationAssembler: DynamicWorkflowExecutionPreparationAssembly = {
      assemble(input) {
        received.push({
          snapshot: input.preparedExecution.snapshot(),
          companionRunCount: input.preparedExecution.companionRunPlans().length,
        });
        return {
          ...input.preparedExecution.snapshot(),
          id: 'prepared-by-assembler',
        };
      },
    };

    const preparation = createPrepareDynamicWorkflowExecutionUseCase({
      preparationAssembler,
    }).conduct({
      id: 'prep-result-assembler',
      requestRefId: 'req-result-assembler',
      route: 'workspace_edit_plan',
      workflow,
      primaryRun: {
        runId: 'primary-run-result-assembler',
        label: 'Primary Agent',
        instruction: 'edit app',
        outputSummary: 'workspace edit plan ready',
      },
      contextSeeds: [],
    });

    expect(preparation).toMatchObject({
      id: 'prepared-by-assembler',
      status: 'prepared',
    });
    expect(received).toEqual([{
      snapshot: expect.objectContaining({
        id: 'prep-result-assembler',
        status: 'prepared',
      }),
      companionRunCount: 1,
    }]);
  });

  it('prepares companion run plans through the workflow-declaration domain', () => {
    const preparation = createPrepareDynamicWorkflowExecutionUseCase().conduct({
      id: 'prep-1',
      requestRefId: 'req-1',
      route: 'workspace_edit_plan',
      workflow,
      primaryRun: {
        runId: 'primary-run-1',
        label: 'Primary Agent',
        instruction: 'edit app',
        outputSummary: 'workspace edit plan ready',
      },
      contextSeeds: [],
    });

    expect(preparation).toMatchObject({
      status: 'prepared',
      workflowPlanId: 'workflow-plan-1',
      companionRunPlans: [
        expect.objectContaining({
          role: 'risk_reviewer',
          handoff: expect.objectContaining({
            upstreamRunId: 'primary-run-1',
            package: expect.objectContaining({
              status: 'ready',
              task: expect.objectContaining({
                route: 'workspace_edit_plan',
                outputKind: 'workspace_edit_plan',
              }),
            }),
          }),
        }),
      ],
    });
  });
});
