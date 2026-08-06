import type { PromptRunRequestRef } from '../../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  AgentWorkflowRouteContract,
  ContinuationSignal,
} from '@collab/feature-conversation/read-model';
import type { PromptRunContextRef } from '../../../../../domain/prompt-run/index.js';
import type { PromptRunSessionRecallHit } from '../../../../../domain/prompt-run/index.js';
import type { SessionPersistence } from '../../../../ports/outbound/session/session-persistence.js';
import { StoredHandoffReloadRequest } from '../../../../../domain/run-quality/index.js';
import { recoverPromptRunContinuation } from './prompt-run-continuation-recovery.js';
import { PromptRouteContext } from '../../prompt-route/index.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Original request',
  excerpt: 'Continue the previous task',
};

const continuationSignal: ContinuationSignal = {
  present: true,
  phrases: ['continue'],
  scopeHint: 'previous_session',
  confidence: 0.92,
  shouldRequireStateMatch: true,
};

const absentSignal: ContinuationSignal = {
  present: false,
  phrases: [],
  scopeHint: 'unknown',
  confidence: 0,
  shouldRequireStateMatch: false,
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
    evidenceIds: ['evidence-1'],
    policyRuleIds: [],
  },
};

const contextRef: PromptRunContextRef = {
  kind: 'workspace_file',
  path: 'docs/a.md',
  name: 'a.md',
  content: 'A',
};

function persistence(): SessionPersistence {
  const recallHits: readonly PromptRunSessionRecallHit[] = [
    {
      kind: 'run_output',
      refId: 'run-1',
      sessionId: 'session-1',
      source: 'run',
      excerpt: 'Previous output',
      createdAt: 1000,
    },
  ];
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
      getRunRecall: vi.fn(),
      search: vi.fn(async () => recallHits),
    },
  };
}

describe('recoverPromptRunContinuation', () => {
  it('does not search session recall when no continuation signal is present', async () => {
    const persist = persistence();

    const recovery = await recoverPromptRunContinuation({
      signal: absentSignal,
      persist,
      workspacePath: '/workspace',
      requestRef,
      instruction: 'Continue',
      routeContext: PromptRouteContext.fromRouteContract(routeContract),
      contextRefs: [contextRef],
    });

    expect(recovery.continuationState).toBeUndefined();
    expect(recovery.handoffReload).toEqual({ requests: [] });
    expect(persist.store.search).not.toHaveBeenCalled();
  });

  it('recovers continuation and request-scoped handoff reload through outbound ports', async () => {
    const persist = persistence();
    const request = StoredHandoffReloadRequest.parse({
      id: 'reload-1',
      runId: 'run-1',
      requestRefId: 'req-1',
      severity: 'blocking',
      reloadPlan: {
        requiredContextKinds: ['workspace_file'],
        includeRefs: ['ctx-1'],
        excludeRefs: [],
        preferLatestHandoff: true,
        requireOperatorReview: true,
      },
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    if (!request) throw new Error('test reload request did not parse');
    const pendingRequests = vi.fn().mockResolvedValue([request]);

    const recovery = await recoverPromptRunContinuation({
      signal: continuationSignal,
      persist,
      workspacePath: '/workspace',
      requestRef,
      instruction: 'Continue the documentation task',
      routeContext: PromptRouteContext.fromRouteContract(routeContract),
      contextRefs: [contextRef],
      handoffReloadRequests: {
        pendingRequests,
        markLoaded: vi.fn(),
      },
    });

    expect(persist.store.search).toHaveBeenCalledWith({
      sessionId: 'session-1',
      query: 'Continue the documentation task',
      kinds: ['run_output', 'trace', 'manifest_context'],
      limit: 6,
    });
    expect(pendingRequests).toHaveBeenCalledWith({
      workspacePath: '/workspace',
      sessionId: 'session-1',
    });
    expect(recovery.continuationState).toMatchObject({
      id: 'continuation-req-1',
      requestRefId: 'req-1',
      status: 'active',
      decisions: [
        {
          id: 'decision-route-1',
          evidenceRefs: ['evidence-1'],
        },
      ],
    });
    expect(recovery.continuationState?.reusableContextRefs.length).toBe(2);
    expect(recovery.handoffReload.plan).toEqual(
      expect.objectContaining({
        requestIds: ['reload-1'],
        includeRefIds: ['ctx-1'],
        requiredContextKinds: ['workspace_file'],
        requiresOperatorReview: true,
      }),
    );
  });

  it('returns a paused continuation state when no current or recalled context can be reused', async () => {
    const recovery = await recoverPromptRunContinuation({
      signal: continuationSignal,
      requestRef,
      instruction: 'Continue',
      routeContext: PromptRouteContext.fromRouteContract(routeContract),
    });

    expect(recovery.continuationState).toMatchObject({
      status: 'paused',
      blockers: [
        {
          kind: 'missing_context',
        },
      ],
    });
    expect(recovery.handoffReload).toEqual({ requests: [] });
  });
});
