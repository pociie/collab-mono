import { describe, expect, it, vi } from 'vitest';
import { PromptRunRouteExecutionReadinessContext } from './prompt-run-route-execution-readiness-context.js';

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
};

describe('PromptRunRouteExecutionReadinessContext', () => {
  it('carries route collaboration, execution context, and runtime claim into handoff readiness', () => {
    const routeControl = { coordination: 'required' };
    const routeExecutionAuthority = { mode: 'runtime' };
    const executionScope = { frameworkRef: 'framework:collab' };
    const routedPrompt = {
      routeControl: vi.fn(() => routeControl),
      routeExecutionAuthority: vi.fn(() => routeExecutionAuthority),
      executionScope: vi.fn(() => executionScope),
    };
    const routeCollaboration = {
      routedPrompt,
      modelAuth: [{ providerId: 'openai' }],
      agentRuntimeProfile: { userId: 'user-1' },
      teamSettings: { entries: [], declarations: [], modelProviders: [], modelAuth: [] },
      runtimeKnowledgeEvidence: [{ id: 'evidence-1' }],
      evaluateSufficiency: { conduct: vi.fn() },
      generateAgentReply: { conduct: vi.fn() },
      generateStructuredOutput: { conduct: vi.fn() },
    };
    const executionContextOpening = {
      orchestratorRun: { id: 'orch-opened' },
      contextRefs: [{ kind: 'workspace_file', path: 'docs/a.md', name: 'a.md' }],
      continuationState: { id: 'cont-1' },
      handoffReloadPlan: { requestIds: ['reload-1'] },
    };
    const runtimeClaimBinding = {
      orchestratorRun: { id: 'orch-bound' },
      readiness: {
        runtimeClaim: {
          reason: 'Writer matched',
          primaryFlowId: 'flow-1',
          flowIds: ['flow-1'],
          workAreaIds: ['docs'],
        },
        primaryFlowId: 'flow-1',
        handoffFlow: { id: 'flow-1' },
      },
    };
    const promptRunLookup = {};
    const client = { id: 'socket-1', emit: vi.fn() };

    const handoffReadiness = PromptRunRouteExecutionReadinessContext.from({
      client,
      request,
      workspacePath: '/workspace/project',
      requestRef,
      routeCollaboration: routeCollaboration as never,
      executionContextOpening: executionContextOpening as never,
      runtimeClaimBinding: runtimeClaimBinding as never,
      promptRunLookup: promptRunLookup as never,
    }).handoffReadiness();

    expect(handoffReadiness).toEqual(
      expect.objectContaining({
        client,
        request,
        modelAuth: routeCollaboration.modelAuth,
        requestRef,
        orchestratorRun: runtimeClaimBinding.orchestratorRun,
        primaryFlowId: 'flow-1',
        contextRefs: executionContextOpening.contextRefs,
        workspacePath: '/workspace/project',
        agentRuntimeProfile: routeCollaboration.agentRuntimeProfile,
        runtimeClaim: runtimeClaimBinding.readiness.runtimeClaim,
        teamSettings: routeCollaboration.teamSettings,
        handoffFlow: runtimeClaimBinding.readiness.handoffFlow,
        continuationState: executionContextOpening.continuationState,
        handoffReloadPlan: executionContextOpening.handoffReloadPlan,
        runtimeKnowledgeEvidence: routeCollaboration.runtimeKnowledgeEvidence,
        evaluateSufficiency: routeCollaboration.evaluateSufficiency,
        generateAgentReply: routeCollaboration.generateAgentReply,
        generateStructuredOutput: routeCollaboration.generateStructuredOutput,
        promptRunLookup,
        routeControl,
        routeExecutionAuthority,
        executionScope,
      }),
    );
    expect(routedPrompt.routeControl).toHaveBeenCalledTimes(1);
    expect(routedPrompt.routeExecutionAuthority).toHaveBeenCalledTimes(1);
    expect(routedPrompt.executionScope).toHaveBeenCalledTimes(1);
  });
});
