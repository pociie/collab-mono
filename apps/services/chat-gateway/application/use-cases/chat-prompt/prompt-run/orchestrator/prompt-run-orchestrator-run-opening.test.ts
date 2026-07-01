import { describe, expect, it, vi } from 'vitest';
import type {
  RouteInstructionRequestOutput,
} from '@collab/feature-conversation/inbound';
import type {
  AgentWorkflowRouteContract,
} from '@collab/feature-conversation/read-model';
import {
  RoutedPromptRequest,
} from '../../prompt-route/index.js';
import {
  PromptRunOrchestratorRunOpening,
} from './prompt-run-orchestrator-run-opening.js';

function routeContract(): AgentWorkflowRouteContract {
  return {
    id: 'route-1',
    requestRefId: 'req-1',
    routeKind: 'model_response',
    topology: 'direct',
    selectedAgents: [],
    modelSelection: { tier: 'default' },
    contextPlan: {
      requiredKinds: ['workspace_file'],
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
      reason: 'read-only route',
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
}

function routedPrompt(): RoutedPromptRequest {
  const output: RouteInstructionRequestOutput = {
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
    signalProfile: {} as RouteInstructionRequestOutput['signalProfile'],
    continuationSignal: {
      present: true,
      phrases: ['continue'],
      scopeHint: 'previous_session',
      confidence: 0.9,
      shouldRequireStateMatch: true,
    },
    route: 'model_response',
    routeContract: routeContract(),
    requestRef: {
      id: 'req-1',
      label: 'Request',
      excerpt: 'Continue work',
    },
  };
  return RoutedPromptRequest.from(output);
}

describe('PromptRunOrchestratorRunOpening', () => {
  it('creates the orchestrator run and publishes context assembly traces', () => {
    const client = { emit: vi.fn() };
    const prompt = routedPrompt();
    const orchestratorRun = {
      id: 'orch-1',
      requestRefId: 'req-1',
      userInstruction: 'Continue work',
      status: 'running' as const,
      contextRefs: [],
      subAgentRunIds: [],
      createdAt: 1,
    };
    const runs = {
      createOrchestratorRun: vi.fn(() => orchestratorRun),
      emitRunTrace: vi.fn(),
    };

    const opening = PromptRunOrchestratorRunOpening.from({ runs }).open({
      client,
      requestRef: prompt.requestRef(),
      taskRef: { id: 'task-1', label: 'Task' },
      content: 'Continue work',
      contextRefs: [{ kind: 'workspace_file', path: 'docs/a.md', name: 'a.md' }],
      routedPrompt: prompt,
      routeContext: prompt.routeContext(),
      continuationState: {
        id: 'cont-1',
        requestRefId: 'req-1',
        status: 'active',
        title: 'Continuation',
        summary: 'Continue previous work',
        changedFiles: [],
        decisions: [],
        rejectedApproaches: [],
        blockers: [],
        nextActions: [],
        reusableContextRefs: [],
        staleContextRefs: [],
        lastHandoffPackageIds: [],
        revision: {
          version: 1,
          createdAt: '2026-06-30T00:00:00.000Z',
          updatedAt: '2026-06-30T00:00:00.000Z',
          changes: [],
        },
        updatedAt: '2026-06-30T00:00:00.000Z',
      },
      contextAssembly: {
        contextEvidenceTraceInput: () => ({
          routeContext: {
            id: 'route-1',
            requiredKinds: ['workspace_file'],
            missingKinds: [],
          },
          refs: [{ kind: 'workspace_file', name: 'a.md', path: 'docs/a.md' }],
          decisions: [{
            requirementKind: 'workspace_file',
            sourceKind: 'workspace_file',
            label: 'a.md',
            status: 'loaded',
            reason: 'test',
            contextRefKind: 'workspace_file',
            path: 'docs/a.md',
          }],
        }),
      },
      runtimeArtifact: {
        artifactOverrideTraceInput: () => ({
          overrideSource: 'compiled-artifact-overrides-team-settings',
          artifactBundle: { source: 'compiled-artifact', scope: 'personal' },
          diagnostics: [{
            agentId: 'writer',
            fields: ['instructions'],
            source: 'compiled-artifact-overrides-team-settings',
          }],
        }),
      },
      compactedKinds: [],
    });

    expect(opening.orchestratorRun).toBe(orchestratorRun);
    expect(runs.createOrchestratorRun).toHaveBeenCalledWith(client, {
      requestRef: prompt.requestRef(),
      taskRef: { id: 'task-1', label: 'Task' },
      content: 'Continue work',
      contextRefs: [{ kind: 'workspace_file', path: 'docs/a.md', name: 'a.md' }],
    }, undefined);
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, expect.objectContaining({
      runId: 'orch-1',
      runKind: 'orchestrator',
      type: 'context_assembly',
      detail: expect.objectContaining({ kind: 'continuation_loaded' }),
    }));
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, expect.objectContaining({
      runId: 'orch-1',
      runKind: 'orchestrator',
      type: 'context_assembly',
    }));
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, expect.objectContaining({
      runId: 'orch-1',
      runKind: 'orchestrator',
      type: 'guardrail',
    }));
  });
});
