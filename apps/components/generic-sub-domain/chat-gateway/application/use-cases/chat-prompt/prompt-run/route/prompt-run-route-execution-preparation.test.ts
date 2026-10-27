import { describe, expect, it, vi } from 'vitest';
import { PromptRunRouteExecutionPreparation } from './prompt-run-route-execution-preparation.js';

const requestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'Write docs',
};

const request = {
  teamId: 'team-1',
  userId: 'user-1',
  content: 'Write docs',
  history: [],
  taskRef: { id: 'task-1', label: 'Task' },
};

const routeWorkflowExpectation = {
  routeId: 'route-1',
  requestRefId: 'req-1',
  routeKind: 'workspace_edit_plan' as const,
  topology: 'orchestrator_worker' as const,
  workflowRefs: ['loop:plan-review'],
  routeLevelAgentRoles: ['workspace_editor'],
  requiredEvidenceKinds: ['route_contract'],
  outputContractKinds: ['route_workflow_expectation'],
  coordinationRequired: true,
  coordinationKinds: ['approval_required' as const],
  findings: [],
  source: 'gateway_route_handoff_projection' as const,
};

describe('PromptRunRouteExecutionPreparation', () => {
  it('opens execution context, selects runtime claim, and prepares route execution handoff', async () => {
    const client = { id: 'socket-1', emit: vi.fn() };
    const routeContext = { id: 'route-context' };
    const promptRoute = {
      answerTarget: vi.fn(() => ({ kind: 'workspace_edit_approval' as const })),
    };
    const routeControl = { control: true };
    const routeExecutionAuthority = { authority: true };
    const executionScope = { frameworkRef: 'framework:collab' };
    const routedPrompt = {
      routeContext: vi.fn(() => routeContext),
      promptRoute: vi.fn(() => promptRoute),
      routeControl: vi.fn(() => routeControl),
      routeExecutionAuthority: vi.fn(() => routeExecutionAuthority),
      executionScope: vi.fn(() => executionScope),
    };
    const openedRun = {
      id: 'orch-1',
      requestRefId: 'req-1',
      userInstruction: 'Write docs',
      status: 'running' as const,
      contextRefs: [],
      subAgentRunIds: [],
      createdAt: 1,
    };
    const settledRun = {
      ...openedRun,
      boundFlowIds: ['flow-1'],
    };
    const executionContextOpening = {
      open: vi.fn(async () => ({
        orchestratorRun: openedRun,
        contextRefs: [{ kind: 'workspace_file', path: 'docs/a.md', name: 'a.md' }],
        continuationState: { id: 'cont-1' },
        handoffReloadPlan: { requestIds: [] },
      })),
    };
    const runtimeClaimReadiness = {
      runtimeClaim: {
        reason: 'Writer matched',
        primaryFlowId: 'flow-1',
        flowIds: ['flow-1'],
        workAreaIds: ['docs'],
      },
      primaryFlowId: 'flow-1',
      handoffFlow: { id: 'flow-1' },
    };
    const runtimeClaimSelection = {
      select: vi.fn(() => ({
        orchestratorRun: settledRun,
        readiness: runtimeClaimReadiness,
      })),
    };
    const routeExecutionHandoff = {};
    const routeExecutionReadiness = {
      prepare: vi.fn(() => routeExecutionHandoff),
    };
    const promptRunLookup = vi.fn(() => ({}) as never);
    const runtimeContextDisclosureShadowObserver = { observe: vi.fn() };
    const routeCollaboration = {
      routedPrompt,
      runtimeArtifact: { artifact: true },
      teamSettings: { entries: [], declarations: [], modelProviders: [], modelAuth: [] },
      routingKnowledge: { query: 'Write docs' },
      agentRuntimeProfile: { userId: 'user-1' },
      routingContextSummary: { summary: 'routing' },
      modelAuth: [{ providerId: 'openai' }],
      runtimeKnowledgeEvidence: [{ id: 'evidence-1' }],
      routeWorkflowExpectation,
      evaluateSufficiency: { conduct: vi.fn() },
      generateAgentReply: { conduct: vi.fn() },
      generateStructuredOutput: { conduct: vi.fn() },
    };

    const preparation = await PromptRunRouteExecutionPreparation.from({
      sessionPersistenceResolver: {} as never,
      handoffReloadRequests: {} as never,
      documentReader: {} as never,
      workspaceEditApplier: {} as never,
      hotCache: {} as never,
      runs: {} as never,
      client,
      runtimeExecutionEnvironment: {} as never,
      executionContextOpening: executionContextOpening as never,
      runtimeClaimSelection: runtimeClaimSelection as never,
      routeExecutionReadiness: routeExecutionReadiness as never,
      promptRunLookup,
      runtimeContextDisclosureShadowObserver,
    }).prepare({
      client,
      request,
      workspacePath: '/workspace/project',
      requestRef,
      routeCollaboration: routeCollaboration as never,
    });

    expect(executionContextOpening.open).toHaveBeenCalledWith({
      client,
      taskRef: { id: 'task-1', label: 'Task' },
      runtimeArtifact: { artifact: true },
      request,
      workspacePath: '/workspace/project',
      requestRef,
      routedPrompt,
      routeContext,
      teamSettings: routeCollaboration.teamSettings,
      routingKnowledge: routeCollaboration.routingKnowledge,
    });
    expect(runtimeClaimSelection.select).toHaveBeenCalledWith({
      orchestratorRun: openedRun,
      routedPrompt,
      routeContext,
      teamSettings: routeCollaboration.teamSettings,
      agentRuntimeProfile: routeCollaboration.agentRuntimeProfile,
      routingContextSummary: routeCollaboration.routingContextSummary,
    });
    expect(runtimeContextDisclosureShadowObserver.observe).toHaveBeenCalledWith({
      client,
      runId: 'orch-1',
      requestRefId: 'req-1',
      requestSummary: 'Write docs',
      workspacePath: '/workspace/project',
      generateStructuredOutput: routeCollaboration.generateStructuredOutput,
    });
    expect(routeExecutionReadiness.prepare).toHaveBeenCalledWith(
      expect.objectContaining({
        client,
        request,
        modelAuth: routeCollaboration.modelAuth,
        requestRef,
        orchestratorRun: settledRun,
        primaryFlowId: 'flow-1',
        contextRefs: [{ kind: 'workspace_file', path: 'docs/a.md', name: 'a.md' }],
        workspacePath: '/workspace/project',
        runtimeClaim: runtimeClaimReadiness.runtimeClaim,
        handoffFlow: runtimeClaimReadiness.handoffFlow,
        continuationState: { id: 'cont-1' },
        handoffReloadPlan: { requestIds: [] },
        routeWorkflowExpectation,
        routeControl,
        routeExecutionAuthority,
        executionScope,
      }),
    );
    expect(preparation).toEqual({
      orchestratorRun: settledRun,
      promptRoute,
      routeExecutionHandoff,
    });
  });
});
