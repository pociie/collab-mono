import type {
  PromptRunRequestRef,
} from '../../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  AgentWorkflowRouteContract,
} from '@collab/feature-conversation/read-model';
import type {
  PromptRunContextRef,
} from '../../../../../domain/prompt-run/index.js';
import type {
  SessionPersistence,
} from '../../../../ports/outbound/session/session-persistence.js';
import {
  PromptRouteContext,
  RoutedPromptRequest,
} from '../../prompt-route/index.js';
import {
  PromptRunContextReadiness,
} from './prompt-run-context-readiness.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'Continue work',
};

function routeContract(): AgentWorkflowRouteContract {
  return {
    id: 'route-1',
    requestRefId: 'req-1',
    routeKind: 'model_response',
    topology: 'direct',
    selectedAgents: [],
    modelSelection: { tier: 'default' },
    contextPlan: {
      requiredKinds: ['mission_doc'],
      optionalKinds: [],
      missingKinds: ['mission_doc'],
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
}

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
      search: vi.fn(async () => []),
      getRunRecall: vi.fn(),
    },
  };
}

describe('PromptRunContextReadiness', () => {
  it('assembles requested context refs and prepares hydrated execution context together', async () => {
    const persist = persistence();
    const sessionPersistenceResolver = {
      resolve: vi.fn(() => persist),
    };
    const readDocumentBody = vi.fn(async () => ({
      title: 'Mission',
      body: 'Mission body',
      truncated: false,
    }));
    const existingRefs: PromptRunContextRef[] = [{
      kind: 'chat_message',
      id: 'msg-1',
      label: 'Original request',
      excerpt: 'Need context',
      content: 'Need context',
    }];
    const routedPrompt = RoutedPromptRequest.from({
      intent: {
        kind: 'reply_requested',
        confidence: 0.9,
        reason: 'test',
        evidence: {
          asksForStatus: 0,
          asksForExplanation: 0,
          asksForPlan: 0,
          asksForReview: 0,
          asksForConfirmation: 0,
          asksForCancel: 0,
          asksForContext: 0,
          asksForAgentConfiguration: 0,
          asksForWorkflowManagement: 0,
          asksForFailureRecovery: 0,
          hasHighRiskAction: 0,
          authorizesWrite: 0,
          deniesWrite: 0,
          asksBeforeWrite: 0,
          hasWorkspaceTarget: 0,
          hasCodeTarget: 0,
          hasDocumentTarget: 0,
          hasUiTarget: 0,
          hasConfigTarget: 0,
          hasConcreteTarget: false,
        },
        writePermission: 'not_applicable',
        targetType: 'unknown',
        targetRefs: [],
      },
      signalProfile: {} as never,
      continuationSignal: {
        present: false,
        phrases: [],
        scopeHint: 'unknown',
        confidence: 0,
        shouldRequireStateMatch: false,
      },
      route: 'model_response',
      routeContract: routeContract(),
      requestRef,
    });

    const readiness = await PromptRunContextReadiness.from({
      sessionPersistenceResolver,
      handoffReloadRequests: { pendingRequests: vi.fn(async () => []), markLoaded: vi.fn() },
      documentReader: { readDocumentBody },
      workspaceEditApplier: {
        applyPlan: vi.fn(),
        summarizeDiff: vi.fn(),
      },
      hotCache: {
        hasOrchestratorRun: vi.fn(() => false),
        hasSubAgentRun: vi.fn(() => false),
      },
    }).prepare({
      request: {
        teamId: 'team-1',
        content: 'Need context',
        contextRefs: existingRefs,
      },
      workspacePath: '/workspace/project',
      requestRef,
      routedPrompt,
      routeContext: PromptRouteContext.fromRouteContract(routeContract()),
      teamSettings: {
        contextEvidence: {
          mission_doc: [{ kind: 'routing_knowledge', sourceRef: 'mission-1', label: 'Mission' }],
        },
      },
      routingKnowledge: {
        provider: 'local_manifest',
        mode: 'hybrid',
        query: 'Need context',
        documentCount: 1,
        documents: [{
          id: 'mission-1',
          kind: 'mission_doc',
          sourcePath: 'resources/mission.md',
          title: 'Mission',
          tags: ['mission_doc'],
          policyHints: [],
          score: 0.9,
          excerpt: 'Mission body',
        }],
        policyHints: [],
        similarScenarios: [],
        knownFailures: [],
      },
    });

    expect(sessionPersistenceResolver.resolve).toHaveBeenCalledWith({
      workspacePath: '/workspace/project',
      teamId: 'team-1',
    });
    expect(readDocumentBody).toHaveBeenCalledWith('team-1', 'routing-knowledge:mission-1');
    expect(readiness.contextAssembly.requestedContextRefs()).toEqual([
      existingRefs[0],
      {
        kind: 'mission_doc',
        id: 'routing-knowledge:mission-1',
        label: 'Mission',
        excerpt: 'Mission body',
        body: 'Source: resources/mission.md\n\nMission body',
      },
    ]);
    expect(readiness.contextRefs).toEqual([
      existingRefs[0],
      {
        kind: 'mission_doc',
        id: 'routing-knowledge:mission-1',
        label: 'Mission',
        excerpt: 'Mission body',
        body: 'Mission body',
      },
    ]);
    expect(readiness.compactedKinds).toEqual([]);
  });
});
