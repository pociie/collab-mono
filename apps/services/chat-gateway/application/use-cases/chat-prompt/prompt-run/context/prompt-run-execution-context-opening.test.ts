import { describe, expect, it, vi } from 'vitest';
import {
  PromptRunExecutionContextOpening,
} from './prompt-run-execution-context-opening.js';

describe('PromptRunExecutionContextOpening', () => {
  it('prepares execution context and opens the orchestrator run with the assembled context', async () => {
    const client = { id: 'socket-1', emit: vi.fn() };
    const requestRef = {
      id: 'req-1',
      label: 'Request',
      excerpt: 'Continue work',
    };
    const taskRef = {
      id: 'task-1',
      label: 'Task',
      status: 'running' as const,
    };
    const contextRefs = [{ kind: 'workspace_file', path: 'docs/a.md', name: 'a.md' }];
    const contextAssembly = {
      requestedContextRefs: vi.fn(() => contextRefs),
    };
    const continuationState = {
      id: 'cont-1',
      requestRefId: 'req-1',
      status: 'active' as const,
    };
    const handoffReloadPlan = {
      requestIds: ['reload-1'],
      includeRefIds: ['ctx-1'],
      excludeRefIds: [],
      requiredContextKinds: ['workspace_file'],
      requiresOperatorReview: false,
    };
    const persist = { store: {} };
    const contextReadiness = {
      prepare: vi.fn(async () => ({
        contextAssembly,
        persist,
        continuationState,
        handoffReload: {
          plan: handoffReloadPlan,
        },
        contextRefs,
        compactedKinds: ['session_state'],
      })),
    };
    const orchestratorRun = {
      id: 'orch-1',
      requestRefId: 'req-1',
      userInstruction: 'Continue work',
      status: 'running' as const,
      contextRefs,
      subAgentRunIds: [],
      createdAt: 1,
    };
    const orchestratorOpening = {
      open: vi.fn(() => ({ orchestratorRun })),
    };
    const request = {
      teamId: 'team-1',
      userId: 'user-1',
      content: 'Continue work',
      history: [],
      contextRefs: [],
    };
    const routedPrompt = { continuationSignal: vi.fn() };
    const routeContext = {};
    const runtimeArtifact = {};
    const teamSettings = { contextEvidence: undefined };
    const routingKnowledge = {
      provider: 'local_manifest',
      mode: 'hybrid',
      query: 'Continue work',
      documentCount: 0,
      documents: [],
      policyHints: [],
      similarScenarios: [],
      knownFailures: [],
    };

    const opening = await PromptRunExecutionContextOpening.from({
      sessionPersistenceResolver: {} as never,
      handoffReloadRequests: {} as never,
      documentReader: {} as never,
      workspaceEditApplier: {} as never,
      hotCache: {} as never,
      runs: {} as never,
      contextReadiness: contextReadiness as never,
      orchestratorOpening: orchestratorOpening as never,
    }).open({
      client,
      taskRef,
      runtimeArtifact: runtimeArtifact as never,
      request,
      workspacePath: '/workspace/project',
      requestRef,
      routedPrompt: routedPrompt as never,
      routeContext: routeContext as never,
      teamSettings,
      routingKnowledge: routingKnowledge as never,
    });

    expect(contextReadiness.prepare).toHaveBeenCalledWith({
      request,
      workspacePath: '/workspace/project',
      requestRef,
      routedPrompt,
      routeContext,
      teamSettings,
      routingKnowledge,
    });
    expect(orchestratorOpening.open).toHaveBeenCalledWith({
      client,
      requestRef,
      taskRef,
      content: 'Continue work',
      contextRefs,
      persist,
      routedPrompt,
      routeContext,
      continuationState,
      contextAssembly,
      runtimeArtifact,
      compactedKinds: ['session_state'],
    });
    expect(opening).toEqual({
      orchestratorRun,
      contextRefs,
      continuationState,
      handoffReloadPlan,
    });
  });
});
