import { describe, expect, it, vi } from 'vitest';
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
  const runtimeMaterialReadiness = {
    prepare: vi.fn(async () => runtimeMaterial),
  };
  const modelReadiness = {
    prepare: vi.fn(() => ({ ok: true })),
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
    runtimeMaterialReadiness,
    modelReadiness,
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
      openRuntimeRouteSession,
      closeRuntimeRouteSession,
      runtimeMaterialReadiness: runtimeMaterialReadiness as never,
      modelReadiness: modelReadiness as never,
      resolveAvailableModelExecution: resolveAvailableModelExecution as never,
    }),
  };
}

describe('PromptRunRouteCollaborationReadiness', () => {
  it('prepares runtime materials and preserves the deterministic opening route', async () => {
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
    const routeCollaboration = result.routeCollaboration();
    expect(routeCollaboration).toMatchObject({
      routedPrompt,
      runtimeArtifact: context.runtimeMaterial.runtimeArtifact,
      artifactReadinessSummary: context.runtimeMaterial.artifactReadinessSummary,
      teamSettings: context.runtimeMaterial.teamSettings,
      routingKnowledge: context.runtimeMaterial.routingKnowledge,
      routeWorkflowExpectation,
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
        routedPrompt,
      },
    });
  });

  it('stops before typed route transfer when model execution is unavailable', async () => {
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
    expect(context.closeRuntimeRouteSession.close).toHaveBeenCalledWith(context.issuedSession());
  });

  it('closes the opened session when model execution settlement throws before snapshot transfer', async () => {
    const context = readiness(workspaceWriteAccessEvidence(), {
      resolveAvailableModelExecution: vi.fn(() => {
        throw new Error('model settlement failure');
      }),
    });

    await expect(
      context.collaboration.readiness({
        client: { emit: vi.fn() },
        request: request(),
        workspaceWriteAccess: workspaceWriteAccessEvidence(),
        requestRef,
        routedPrompt: { id: 'routed-prompt' } as never,
        routeWorkflowExpectation,
      }),
    ).rejects.toThrow('model settlement failure');

    expect(context.closeRuntimeRouteSession.close).toHaveBeenCalledTimes(1);
    expect(context.closeRuntimeRouteSession.close).toHaveBeenCalledWith(context.issuedSession());
  });
});
