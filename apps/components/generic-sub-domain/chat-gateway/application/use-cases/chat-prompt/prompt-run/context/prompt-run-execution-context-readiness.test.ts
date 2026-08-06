import type { PromptRunRequestRef } from '../../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  AgentWorkflowRouteContract,
  ContinuationSignal,
} from '@collab/feature-conversation/read-model';
import type { PromptRunContextRef } from '../../../../../domain/prompt-run/index.js';
import type { SessionPersistence } from '../../../../ports/outbound/session/session-persistence.js';
import { PromptRouteContext } from '../../prompt-route/index.js';
import { PromptRunExecutionContextReadiness } from './prompt-run-execution-context-readiness.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'Continue work',
};

const continuationSignal: ContinuationSignal = {
  present: true,
  phrases: ['continue'],
  scopeHint: 'previous_session',
  confidence: 0.9,
  shouldRequireStateMatch: true,
};

const routeContract: AgentWorkflowRouteContract = {
  id: 'route-1',
  requestRefId: 'req-1',
  routeKind: 'model_response',
  topology: 'direct',
  selectedAgents: [],
  modelSelection: { tier: 'default' },
  contextPlan: {
    requiredKinds: [],
    optionalKinds: [],
    missingKinds: [],
  },
  toolPolicy: {
    workspaceEdit: 'disabled',
    webSearch: 'disabled',
    localTools: 'guided',
  },
  approvalPolicy: {
    required: false,
    reason: 'read-only response',
  },
  controlPlane: {
    artifactExpectations: [],
    surfaces: [],
  },
  trace: {
    classifier: 'deterministic',
    confidence: 0.9,
    reasoning: 'test',
    evidenceIds: [],
    policyRuleIds: [],
  },
};

function persistence(): SessionPersistence {
  return {
    sessionId: 'session-1',
    store: {
      ensureSession: vi.fn(),
      appendMessage: vi.fn(),
      appendRun: vi.fn(),
      appendRunOutput: vi.fn(),
      updateRunStatus: vi.fn(),
      appendTrace: vi.fn(),
      appendManifest: vi.fn(),
      search: vi.fn(async () => [
        {
          kind: 'run_output' as const,
          refId: 'run-1',
          sessionId: 'session-1',
          runId: 'run-1',
          excerpt: 'Previous output',
          source: 'run',
          createdAt: 1000,
        },
      ]),
      getRunRecall: vi.fn(),
    },
  };
}

describe('PromptRunExecutionContextReadiness', () => {
  it('prepares persistence, continuation recovery, hydrated refs, and compaction as one context collaboration', async () => {
    const persist = persistence();
    const sessionPersistenceResolver = {
      resolve: vi.fn(() => persist),
    };
    const pendingRequests = vi.fn(async () => []);
    const readDocumentBody = vi.fn(async () => ({
      title: 'Mission',
      body: 'Mission body',
      truncated: false,
    }));
    const summarizeDiff = vi.fn(async () => ({
      summary: 'Changed docs',
      files: [{ path: 'docs/a.md', additions: 2 }],
    }));
    const contextRefs: PromptRunContextRef[] = [
      { kind: 'mission_doc', id: 'mission-1', label: 'Mission' },
      { kind: 'git_diff', id: 'diff-1', label: 'Current diff' },
    ];

    const readiness = await PromptRunExecutionContextReadiness.from({
      sessionPersistenceResolver,
      handoffReloadRequests: { pendingRequests, markLoaded: vi.fn() },
      documentReader: { readDocumentBody },
      workspaceEditApplier: {
        applyPlan: vi.fn(),
        summarizeDiff,
      },
      hotCache: {
        hasOrchestratorRun: vi.fn(() => false),
        hasSubAgentRun: vi.fn(() => false),
      },
    }).prepare({
      signal: continuationSignal,
      workspacePath: '/workspace/project',
      teamId: 'team-1',
      requestRef,
      instruction: 'Continue work',
      routeContext: PromptRouteContext.fromRouteContract(routeContract),
      contextRefs,
    });

    expect(sessionPersistenceResolver.resolve).toHaveBeenCalledWith({
      workspacePath: '/workspace/project',
      teamId: 'team-1',
    });
    expect(persist.store.search).toHaveBeenCalledWith({
      sessionId: 'session-1',
      query: 'Continue work',
      kinds: ['run_output', 'trace', 'manifest_context'],
      limit: 6,
    });
    expect(pendingRequests).toHaveBeenCalledWith({
      workspacePath: '/workspace/project',
      sessionId: 'session-1',
    });
    expect(readDocumentBody).toHaveBeenCalledWith('team-1', 'mission-1');
    expect(summarizeDiff).toHaveBeenCalledWith('/workspace/project', []);
    expect(readiness.persist).toBe(persist);
    expect(readiness.handoffReload).toEqual({ requests: [] });
    expect(readiness.contextRefs).toEqual([
      { kind: 'mission_doc', id: 'mission-1', label: 'Mission', body: 'Mission body' },
      {
        kind: 'git_diff',
        id: 'diff-1',
        label: 'Current diff',
        excerpt: 'Changed docs',
        summary: 'Changed docs',
        files: [{ path: 'docs/a.md', additions: 2 }],
      },
    ]);
    expect(readiness.compactedKinds).toEqual([]);
  });
});
