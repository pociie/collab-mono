import { describe, expect, it, vi } from 'vitest';
import type { AgentWorkflowRouteContract } from '@collab/feature-conversation/read-model';
import { PromptRunAvailableModelExecution } from '../../../../../domain/prompt-run/index.js';
import { PromptRunRouteCollaborationReadiness } from './prompt-run-route-collaboration-readiness.js';
import type { WorkspaceWriteAccessEvidence } from '../../../../ports/outbound/workspace/workspace-write-access-resolver.js';
import type { RuntimeRouteSession } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';

const requestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'Write docs',
};

const routeWorkflowExpectation = {
  routeId: 'opening-route',
  requestRefId: 'req-1',
  routeKind: 'model_response' as const,
  topology: 'direct' as const,
  workflowRefs: ['loop:opening'],
  routeLevelAgentRoles: [],
  requiredEvidenceKinds: ['route_contract'],
  outputContractKinds: ['route_workflow_expectation'],
  coordinationRequired: false,
  coordinationKinds: [],
  findings: ['workflow context prepared'],
  source: 'gateway_route_handoff_projection' as const,
};

function workspaceWriteAccessEvidence(): WorkspaceWriteAccessEvidence {
  return Object.freeze({
    hasWriteAccess: false,
    workspacePath: '/workspace/project',
    source: 'unavailable',
    evidenceRefs: Object.freeze([]),
  });
}

function routeContract(): AgentWorkflowRouteContract {
  return {
    id: 'structured-route',
    requestRefId: 'req-1',
    routeKind: 'workspace_edit_plan',
    topology: 'orchestrator_worker',
    selectedAgents: [
      { agentId: 'agent-1', role: 'workspace_editor', reason: 'Structured edit route' },
    ],
    modelSelection: { tier: 'default' },
    contextPlan: {
      requiredKinds: ['workspace_file'],
      optionalKinds: [],
      missingKinds: [],
    },
    toolPolicy: {
      workspaceEdit: 'approval_required',
      webSearch: 'disabled',
      localTools: 'guided',
    },
    approvalPolicy: {
      required: true,
    },
    controlPlane: {
      artifactExpectations: [],
      surfaces: [],
    },
    trace: {
      classifier: 'llm_structured',
      confidence: 0.91,
      reasoning: 'structured route selected an edit plan',
      evidenceIds: ['ev-structured'],
      policyRuleIds: ['policy-approval'],
    },
  };
}

function request() {
  return {
    teamId: 'team-1',
    userId: 'user-1',
    content: 'Write docs',
    history: [{ role: 'user' as const, content: 'Earlier' }],
    providerId: 'openai',
    model: 'gpt-test',
    reasoningEffort: 'medium' as const,
    taskRef: { id: 'task-1', label: 'Task' },
    attachments: [{ path: 'docs/a.md', name: 'a.md' }],
    contextRefs: [{ kind: 'workspace_file' as const, path: 'docs/a.md', name: 'a.md' }],
  };
}

function readiness(
  workspaceWriteAccess: WorkspaceWriteAccessEvidence,
  overrides?: {
    readonly resolveAvailableModelExecution?: (input: unknown) => unknown;
  },
) {
  const runtimeMaterial = {
    workspaceWriteAccess,
    agentRuntimeProfile: { userId: 'user-1' },
    runtimeArtifact: { artifact: true },
    artifactReadinessSummary: {
      status: 'skill_package_material_observed',
      skillPackageRefCount: 1,
      skillDescriptorPathCount: 1,
      mcpCapabilitySnapshotCount: 0,
      assistantHookTriggerCount: 0,
      assistantHookPathCount: 0,
    },
    teamSettings: {
      modelProviders: [],
      modelAuth: [{ providerId: 'openai', selectedModel: 'gpt-test' }],
      entries: [],
      declarations: [],
    },
    routingKnowledge: { query: 'Write docs' },
    runtimeKnowledgeEvidence: [{ id: 'evidence-1' }],
    routingContext: { context: 'routing' },
    routingContextSummary: { summary: 'routing summary' },
  };
  const availableModelExecution = {
    ok: true as const,
    modelAuth: runtimeMaterial.teamSettings.modelAuth,
    generateAgentReply: { conduct: vi.fn() },
    generateStructuredOutput: { conduct: vi.fn() },
    evaluateContextSufficiency: { conduct: vi.fn() },
  };
  const structuredPrompt = {
    id: 'structured-prompt',
    routeContract: vi.fn(() => routeContract()),
  };
  const runtimeMaterialReadiness = {
    prepare: vi.fn(async () => runtimeMaterial),
  };
  const modelReadiness = {
    prepare: vi.fn(() => ({ ok: true })),
  };
  const structuredRouteReadiness = {
    prepare: vi.fn(async () => structuredPrompt),
  };
  const resolveAvailableModelExecution =
    overrides?.resolveAvailableModelExecution ??
    vi.fn(() => PromptRunAvailableModelExecution.from(availableModelExecution));
  const issuedSessions: RuntimeRouteSession[] = [];
  const openRuntimeRouteSession = {
    open: vi.fn(() => {
      const session = Object.freeze({}) as RuntimeRouteSession;
      issuedSessions.push(session);
      return session;
    }),
  };
  const closeRuntimeRouteSession = {
    close: vi.fn((_session: RuntimeRouteSession) => undefined),
  };

  return {
    runtimeMaterial,
    availableModelExecution,
    structuredPrompt,
    runtimeMaterialReadiness,
    modelReadiness,
    structuredRouteReadiness,
    resolveAvailableModelExecution,
    issuedSession: () => issuedSessions.at(-1),
    openRuntimeRouteSession,
    closeRuntimeRouteSession,
    collaboration: PromptRunRouteCollaborationReadiness.from({
      agentRuntimeProfileReader: {} as never,
      teamModelSettingsReader: {} as never,
      runtimeArtifactReader: {} as never,
      mcpDescriptorApprovalCache: {} as never,
      routingKnowledgeRetriever: {} as never,
      modelClientFactory: {} as never,
      contextReviewerFactory: {} as never,
      runtimeModelInteractions: {} as never,
      clientPublisher: {} as never,
      routeInstructionRequest: {} as never,
      openRuntimeRouteSession,
      closeRuntimeRouteSession,
      runtimeMaterialReadiness: runtimeMaterialReadiness as never,
      modelReadiness: modelReadiness as never,
      structuredRouteReadiness: structuredRouteReadiness as never,
      resolveAvailableModelExecution: resolveAvailableModelExecution as never,
    }),
  };
}

describe('PromptRunRouteCollaborationReadiness', () => {
  it('prepares runtime materials, available model execution, and a structured route', async () => {
    const workspaceWriteAccess = workspaceWriteAccessEvidence();
    const context = readiness(workspaceWriteAccess);
    const client = { emit: vi.fn() };
    const inputRequest = request();
    const routedPrompt = { id: 'routed-prompt' };
    const qualitySnapshot = { score: 1 };

    const result = await context.collaboration.readiness({
      client,
      request: inputRequest,
      workspaceWriteAccess,
      requestRef,
      routedPrompt: routedPrompt as never,
      routeWorkflowExpectation,
      qualitySnapshot: qualitySnapshot as never,
    });

    expect(context.runtimeMaterialReadiness.prepare).toHaveBeenCalledWith({
      userId: 'user-1',
      teamId: 'team-1',
      content: 'Write docs',
      attachments: [{ path: 'docs/a.md', name: 'a.md' }],
      contextRefs: [{ kind: 'workspace_file', path: 'docs/a.md', name: 'a.md' }],
      workspaceWriteAccess,
      taskRef: { id: 'task-1', label: 'Task' },
      qualitySnapshot,
    });
    expect(context.modelReadiness.prepare).toHaveBeenCalledWith({
      client,
      teamSettings: context.runtimeMaterial.teamSettings,
      providerId: 'openai',
      model: 'gpt-test',
      reasoningEffort: 'medium',
      requestRef,
      taskRef: { id: 'task-1', label: 'Task' },
      runtimeRouteSession: context.issuedSession(),
    });
    expect(context.structuredRouteReadiness.prepare).toHaveBeenCalledWith({
      routedPrompt,
      generateStructuredOutput: context.availableModelExecution.generateStructuredOutput,
      routingContext: context.runtimeMaterial.routingContext,
      content: 'Write docs',
      workspaceWriteAccess,
      requestRef,
      model: 'gpt-test',
      providerId: 'openai',
    });
    const routeCollaboration = result.routeCollaboration();
    expect(routeCollaboration).toMatchObject({
      routedPrompt: context.structuredPrompt,
      runtimeArtifact: context.runtimeMaterial.runtimeArtifact,
      artifactReadinessSummary: context.runtimeMaterial.artifactReadinessSummary,
      teamSettings: context.runtimeMaterial.teamSettings,
      routingKnowledge: context.runtimeMaterial.routingKnowledge,
      routeWorkflowExpectation: {
        routeId: 'structured-route',
        requestRefId: 'req-1',
        routeKind: 'workspace_edit_plan',
        topology: 'orchestrator_worker',
        workflowRefs: ['loop:opening'],
        routeLevelAgentRoles: ['workspace_editor'],
        requiredEvidenceKinds: [
          'route_contract',
          'route_trace',
          'governance:needs_approval',
          'stop_condition:route_governance_needs_approval',
          'trace:ev-structured',
          'policy:policy-approval',
          'required_action:settle_approval',
        ],
        outputContractKinds: [
          'route_workflow_expectation',
          'agent_role_expectation',
          'approval_requirement',
        ],
        coordinationRequired: true,
        coordinationKinds: ['approval_required', 'multi_agent_topology'],
        findings: ['workflow context prepared'],
        source: 'gateway_route_handoff_projection',
      },
      modelAuth: context.availableModelExecution.modelAuth,
      generateAgentReply: context.availableModelExecution.generateAgentReply,
      generateStructuredOutput: context.availableModelExecution.generateStructuredOutput,
      evaluateSufficiency: context.availableModelExecution.evaluateContextSufficiency,
    });
    expect(routeCollaboration).not.toHaveProperty('workspaceWriteAccess');
    expect(routeCollaboration?.runtimeRouteSession).toBe(context.issuedSession());
    expect(context.closeRuntimeRouteSession.close).not.toHaveBeenCalled();
    expect(result.step()).toMatchObject({
      kind: 'ready',
      routeCollaboration: {
        routedPrompt: context.structuredPrompt,
      },
    });
  });

  it('stops before structured route preparation when model execution is unavailable', async () => {
    const workspaceWriteAccess = workspaceWriteAccessEvidence();
    const context = readiness(workspaceWriteAccess, {
      resolveAvailableModelExecution: vi.fn(() =>
        PromptRunAvailableModelExecution.from({
          ok: false,
          message: 'missing API key',
        }),
      ),
    });

    const result = await context.collaboration.readiness({
      client: { emit: vi.fn() },
      request: request(),
      workspaceWriteAccess,
      requestRef,
      routedPrompt: { id: 'routed-prompt' } as never,
      routeWorkflowExpectation,
    });

    expect(result.routeCollaboration()).toBeUndefined();
    expect(result.step()).toEqual({ kind: 'unavailable' });
    expect(context.structuredRouteReadiness.prepare).not.toHaveBeenCalled();
    expect(context.closeRuntimeRouteSession.close).toHaveBeenCalledWith(context.issuedSession());
  });

  it('closes the opened session when structured routing throws before snapshot transfer', async () => {
    const context = readiness(workspaceWriteAccessEvidence());
    context.structuredRouteReadiness.prepare.mockRejectedValueOnce(new Error('route failure'));

    await expect(
      context.collaboration.readiness({
        client: { emit: vi.fn() },
        request: request(),
        workspaceWriteAccess: workspaceWriteAccessEvidence(),
        requestRef,
        routedPrompt: { id: 'routed-prompt' } as never,
        routeWorkflowExpectation,
      }),
    ).rejects.toThrow('route failure');

    expect(context.closeRuntimeRouteSession.close).toHaveBeenCalledTimes(1);
    expect(context.closeRuntimeRouteSession.close).toHaveBeenCalledWith(context.issuedSession());
  });
});
