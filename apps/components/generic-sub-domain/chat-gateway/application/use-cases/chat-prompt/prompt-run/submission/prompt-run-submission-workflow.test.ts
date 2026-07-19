import type {
  PromptRunRequestRef,
} from '../../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
} from '../../../../../domain/prompt-run/index.js';
import type {
  SubmitPromptRequest,
} from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import {
  PromptRunSubmissionWorkflow,
  type PromptRunSubmissionWorkflowCollaborators,
} from './prompt-run-submission-workflow.js';
import {
  PromptRunRouteCollaborationAvailability,
} from '../../../../../domain/prompt-run/index.js';

type Client = {
  readonly id: string;
  emit(event: string, payload: unknown): void;
};

function client(): Client {
  return {
    id: 'socket-1',
    emit() {},
  };
}

function request(): SubmitPromptRequest {
  return {
    teamId: 'team-1',
    userId: 'user-1',
    content: 'docs 문서를 작성해줘.',
    history: [],
    taskRef: {
      id: 'task-1',
      label: 'Task',
      status: 'running',
    },
  };
}

function requestRef(): PromptRunRequestRef {
  return {
    id: 'req-1',
    label: 'Request',
    excerpt: 'docs 문서를 작성해줘.',
  };
}

function orchestratorRun(): OrchestratorRun {
  return {
    id: 'orch-1',
    requestRefId: 'req-1',
    userInstruction: 'docs 문서를 작성해줘.',
    status: 'running',
    contextRefs: [],
    subAgentRunIds: [],
    createdAt: 1000,
  };
}

function routeWorkflowExpectation() {
  return {
    routeId: 'route-1',
    requestRefId: 'req-1',
    routeKind: 'model_response',
    topology: 'direct',
    workflowRefs: [],
    routeLevelAgentRoles: [],
    requiredEvidenceKinds: ['route_contract'],
    outputContractKinds: ['route_workflow_expectation'],
    coordinationRequired: false,
    coordinationKinds: [],
    findings: [],
    source: 'gateway_route_handoff_projection',
  } as const;
}

function structuredRouteWorkflowExpectation() {
  return {
    routeId: 'structured-route',
    requestRefId: 'req-1',
    routeKind: 'workspace_edit_plan',
    topology: 'orchestrator_worker',
    workflowRefs: ['loop:opening'],
    routeLevelAgentRoles: ['workspace_editor'],
    requiredEvidenceKinds: ['route_contract', 'route_trace', 'policy:approval'],
    outputContractKinds: ['route_workflow_expectation', 'agent_role_expectation', 'approval_requirement'],
    coordinationRequired: true,
    coordinationKinds: ['approval_required', 'multi_agent_topology'],
    findings: ['workflow context prepared'],
    source: 'gateway_route_handoff_projection',
  } as const;
}

function routedPrompt() {
  return {
    routeContext: () => ({
      routingRouteSnapshot: () => ({
        id: 'route-1',
        routeKind: 'model_response',
        topology: 'direct',
        classifier: 'deterministic',
        confidence: 0.9,
        evidenceRefs: [],
        policyRuleIds: [],
      }),
    }),
    routeExecutionExpectation: () => ({
      routeId: 'route-1',
      routeKind: 'model_response',
      topology: 'direct',
      selectedAgentIds: [],
      modelTier: 'default',
      missingContextKinds: [],
      approvalRequired: false,
      workspaceEdit: 'disabled',
      webSearch: 'allowed',
      localTools: 'guided',
      canExecuteWithoutHumanDecision: true,
    }),
  };
}

function structuredRoutedPrompt() {
  return {
    routeContext: () => ({
      routingRouteSnapshot: () => ({
        id: 'structured-route',
        routeKind: 'workspace_edit_plan',
        topology: 'orchestrator_worker',
        classifier: 'llm_structured',
        confidence: 0.91,
        evidenceRefs: ['ev-structured'],
        policyRuleIds: ['policy:approval'],
      }),
    }),
    routeExecutionExpectation: () => ({
      routeId: 'structured-route',
      routeKind: 'workspace_edit_plan',
      topology: 'orchestrator_worker',
      selectedAgentIds: ['agent-1'],
      modelTier: 'default',
      missingContextKinds: [],
      approvalRequired: true,
      workspaceEdit: 'approval_required',
      webSearch: 'disabled',
      localTools: 'guided',
      canExecuteWithoutHumanDecision: false,
    }),
  };
}

function openingSnapshot() {
  return {
    requestRef: requestRef(),
    routedPrompt: routedPrompt(),
    routeWorkflowExpectation: routeWorkflowExpectation(),
  };
}

function tracePublisher() {
  return {
    traceEvent: vi.fn(),
  };
}

describe('PromptRunSubmissionWorkflow', () => {
  it('stops before route execution when route collaboration is unavailable', async () => {
    const routeExecutionPreparation = vi.fn();
    const preparedRouteExecution = {
      start: vi.fn(),
    };
    const routeTracePublisher = tracePublisher();
    const collaborators = {
      tracePublisher: routeTracePublisher,
      openingReadiness: {
        prepare: vi.fn(() => openingSnapshot()),
      },
      routeCollaborationReadiness: {
        readiness: vi.fn(async () => PromptRunRouteCollaborationAvailability.from(undefined)),
      },
      routeExecutionPreparation,
      preparedRouteExecution,
      failureResponse: {
        publish: vi.fn(),
      },
      qualitySnapshot: vi.fn(() => undefined),
    } as unknown as PromptRunSubmissionWorkflowCollaborators;

    const connection = client();
    const emit = vi.spyOn(connection, 'emit');

    await PromptRunSubmissionWorkflow.compose(collaborators).send(connection, request());

    expect(collaborators.routeCollaborationReadiness.readiness).toHaveBeenCalledWith(expect.objectContaining({
      requestRef: { id: 'req-1', label: 'Request', excerpt: 'docs 문서를 작성해줘.' },
    }));
    expect(routeTracePublisher.traceEvent).toHaveBeenCalledWith(connection, expect.objectContaining({
      event: expect.objectContaining({
        type: 'route_workflow_expectation',
        routeKind: 'model_response',
        topology: 'direct',
        routeWorkflowExpectation: expect.objectContaining({
          routeKind: 'model_response',
        }),
        routeExecutionExpectation: expect.objectContaining({
          approvalRequired: false,
          workspaceEdit: 'disabled',
        }),
      }),
      requestRef: { id: 'req-1', label: 'Request', excerpt: 'docs 문서를 작성해줘.' },
    }));
    const tracePayload = routeTracePublisher.traceEvent.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(tracePayload).toMatchObject({
      event: expect.objectContaining({
        type: 'route_workflow_expectation',
        routeWorkflowExpectation: expect.objectContaining({
          routeKind: 'model_response',
        }),
        routeContract: expect.objectContaining({
          routeKind: 'model_response',
        }),
      }),
    });
    expect(tracePayload).not.toHaveProperty('routeWorkflowExpectation');
    expect(tracePayload).not.toHaveProperty('routeContract');
    expect(emit).not.toHaveBeenCalled();
    expect(routeExecutionPreparation).not.toHaveBeenCalled();
    expect(preparedRouteExecution.start).not.toHaveBeenCalled();
    expect(collaborators.failureResponse.publish).not.toHaveBeenCalled();
  });

  it('publishes route workflow trace from the final structured route when collaboration is available', async () => {
    const run = orchestratorRun();
    const routeExecutionHandoff = {};
    const routeTracePublisher = tracePublisher();
    const collaborators = {
      tracePublisher: routeTracePublisher,
      openingReadiness: {
        prepare: vi.fn(() => openingSnapshot()),
      },
      routeCollaborationReadiness: {
        readiness: vi.fn(async () => PromptRunRouteCollaborationAvailability.from({
          routedPrompt: structuredRoutedPrompt(),
          routeWorkflowExpectation: structuredRouteWorkflowExpectation(),
        })),
      },
      routeExecutionPreparation: vi.fn(() => ({
        prepare: vi.fn(async () => ({
          orchestratorRun: run,
          promptRoute: {} as never,
          routeExecutionHandoff: routeExecutionHandoff as never,
        })),
      })),
      preparedRouteExecution: {
        start: vi.fn(),
      },
      failureResponse: {
        publish: vi.fn(),
      },
      qualitySnapshot: vi.fn(() => undefined),
    } as unknown as PromptRunSubmissionWorkflowCollaborators;

    const connection = client();
    const emit = vi.spyOn(connection, 'emit');

    await PromptRunSubmissionWorkflow.compose(collaborators).send(connection, request());

    const tracePayload = routeTracePublisher.traceEvent.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(tracePayload).toMatchObject({
      event: expect.objectContaining({
        type: 'route_workflow_expectation',
        routeKind: 'workspace_edit_plan',
        topology: 'orchestrator_worker',
        routeWorkflowExpectation: expect.objectContaining({
          routeId: 'structured-route',
          workflowRefs: ['loop:opening'],
          findings: ['workflow context prepared'],
          coordinationKinds: ['approval_required', 'multi_agent_topology'],
        }),
        routeContract: expect.objectContaining({
          id: 'structured-route',
          routeKind: 'workspace_edit_plan',
        }),
        routeExecutionExpectation: expect.objectContaining({
          approvalRequired: true,
          workspaceEdit: 'approval_required',
        }),
      }),
    });
    expect(tracePayload).not.toHaveProperty('routeWorkflowExpectation');
    expect(tracePayload).not.toHaveProperty('routeContract');
    expect(emit).not.toHaveBeenCalled();
    expect(collaborators.failureResponse.publish).not.toHaveBeenCalled();
  });

  it('publishes failure responses with the prepared orchestrator run when execution fails', async () => {
    const run = orchestratorRun();
    const failureResponse = {
      publish: vi.fn(() => ({ orchestratorRun: run })),
    };
    const collaborators = {
      tracePublisher: tracePublisher(),
      openingReadiness: {
        prepare: vi.fn(() => openingSnapshot()),
      },
      routeCollaborationReadiness: {
        readiness: vi.fn(async () => PromptRunRouteCollaborationAvailability.from({
          routedPrompt: structuredRoutedPrompt(),
          routeWorkflowExpectation: structuredRouteWorkflowExpectation(),
        })),
      },
      routeExecutionPreparation: vi.fn(() => ({
        prepare: vi.fn(async () => ({
          orchestratorRun: run,
          promptRoute: {} as never,
          routeExecutionHandoff: {} as never,
        })),
      })),
      preparedRouteExecution: {
        start: vi.fn(async () => {
          throw new Error('runtime failed');
        }),
      },
      failureResponse,
      qualitySnapshot: vi.fn(() => undefined),
    } as unknown as PromptRunSubmissionWorkflowCollaborators;

    await PromptRunSubmissionWorkflow.compose(collaborators).send(client(), request());

    expect(failureResponse.publish).toHaveBeenCalledWith(expect.objectContaining({
      error: expect.any(Error),
      requestRef: { id: 'req-1', label: 'Request', excerpt: 'docs 문서를 작성해줘.' },
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      orchestratorRun: run,
    }));
  });
});
