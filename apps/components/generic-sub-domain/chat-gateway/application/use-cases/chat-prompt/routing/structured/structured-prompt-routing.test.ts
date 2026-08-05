import { describe, expect, it, vi } from 'vitest';
import type { RouteInstructionRequestOutput } from '@collab/feature-conversation/inbound';
import type { AgentWorkflowRouteContract } from '@collab/feature-conversation/read-model';
import { resolveStructuredPromptRoute } from './structured-prompt-routing.js';
import type { GenerateStructuredOutput } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import { RoutedPromptRequest } from '../../prompt-route/index.js';
import type { PromptRunRoutingContext } from '../../../../../domain/prompt-run/index.js';
import type { WorkspaceWriteAccessEvidence } from '../../../../ports/outbound/workspace/workspace-write-access-resolver.js';

function routeContract(input: {
  readonly id: string;
  readonly routeKind: AgentWorkflowRouteContract['routeKind'];
  readonly confidence?: number;
}): AgentWorkflowRouteContract {
  return {
    id: input.id,
    requestRefId: 'req-1',
    routeKind: input.routeKind,
    topology: input.routeKind === 'workspace_edit_plan' ? 'orchestrator_worker' : 'direct',
    selectedAgents: [],
    modelSelection: { tier: 'default' },
    contextPlan: {
      requiredKinds: [],
      optionalKinds: [],
      missingKinds: [],
    },
    toolPolicy: {
      workspaceEdit: input.routeKind === 'workspace_edit_plan' ? 'approval_required' : 'disabled',
      webSearch: 'disabled',
      localTools: 'guided',
    },
    approvalPolicy: {
      required: input.routeKind === 'workspace_edit_plan',
      reason: 'test',
    },
    controlPlane: {
      artifactExpectations: [],
      surfaces: [],
    },
    trace: {
      classifier: 'deterministic',
      confidence: input.confidence ?? 0.8,
      reasoning: 'test',
      evidenceIds: [],
      policyRuleIds: [],
    },
  };
}

function routedOutput(
  input: {
    readonly route?: RouteInstructionRequestOutput['route'];
    readonly contractId?: string;
    readonly confidence?: number;
    readonly intentKind?: 'reply_requested' | 'status_requested';
  } = {},
): RouteInstructionRequestOutput {
  const route = input.route ?? 'model_response';
  return {
    intent: {
      kind: input.intentKind ?? 'reply_requested',
      confidence: input.confidence ?? 0.6,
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
    signalProfile: {
      source: input.contractId ?? 'deterministic',
    } as unknown as RouteInstructionRequestOutput['signalProfile'],
    continuationSignal: {
      present: false,
      phrases: [],
      scopeHint: 'unknown',
      confidence: 0,
      shouldRequireStateMatch: false,
    },
    route,
    routeContract: routeContract({
      id: input.contractId ?? 'route-1',
      routeKind: route,
      confidence: input.confidence,
    }),
    requestRef: {
      id: 'req-1',
      label: 'Request',
      excerpt: 'Edit files',
    },
  };
}

const routingContext: PromptRunRoutingContext = {
  request: {
    content: 'Edit files',
    attachments: [],
    contextRefKinds: ['workspace_file'],
  },
  workspace: {
    path: '/workspace',
    hasWriteAccess: false,
  },
  availableAgents: [],
  availableWorkflowTopologies: [],
  availableTools: [],
  qualitySignals: [],
};

function workspaceWriteAccessEvidence(): WorkspaceWriteAccessEvidence {
  return Object.freeze({
    hasWriteAccess: false,
    workspacePath: '/workspace',
    source: 'verified_read_only',
    evidenceRefs: Object.freeze(['opaque-authority-ref-1']),
  });
}

function structuredOutputFrom(value: unknown): GenerateStructuredOutput & {
  readonly conductSpy: (input: unknown) => void;
} {
  const conductSpy = vi.fn();
  return {
    conductSpy,
    async conduct<T>(input: unknown) {
      conductSpy(input);
      return value as T;
    },
  };
}

describe('resolveStructuredPromptRoute', () => {
  it('keeps deterministic route when structured router policy says to skip', async () => {
    const workspaceWriteAccess = workspaceWriteAccessEvidence();
    const routedPrompt = RoutedPromptRequest.from(
      routedOutput({
        route: 'status_query',
        intentKind: 'status_requested',
        confidence: 0.99,
      }),
    );
    const generateStructuredOutput = structuredOutputFrom(undefined);
    const routeInstructionRequest = { conduct: vi.fn() };

    const resolved = await resolveStructuredPromptRoute({
      routedPrompt,
      routeInstructionRequest,
      generateStructuredOutput,
      routingContext,
      content: 'status',
      workspaceWriteAccess,
      requestRef: routedPrompt.requestRef(),
    });

    expect(resolved).toBe(routedPrompt);
    expect(generateStructuredOutput.conductSpy).not.toHaveBeenCalled();
    expect(routeInstructionRequest.conduct).not.toHaveBeenCalled();
  });

  it('selects a structured route after LLM judgement and route port rerun', async () => {
    const workspaceWriteAccess = workspaceWriteAccessEvidence();
    const routedPrompt = RoutedPromptRequest.from(routedOutput());
    const structuredOutput = routedOutput({
      route: 'workspace_edit_plan',
      contractId: 'route-structured',
      confidence: 0.88,
    });
    const routeInstructionRequest = {
      conduct: vi.fn(() => structuredOutput),
    };
    const rawJudgement = {
      primaryIntent: 'edit_workspace',
      workflowTopology: 'orchestrator_worker',
      actionAuthority: 'write_after_approval',
      complexity: 'compound',
      risk: 'medium',
      needsHumanDecision: true,
      needsMoreContext: false,
      selectedAgentIds: ['writer'],
      requiredCapabilities: ['workspace.edit'],
      requiredContextKinds: ['workspace_file'],
      recommendedModelTier: 'strong',
      confidence: 0.82,
      reasoning: 'workspace edit',
    };
    const generateStructuredOutput = structuredOutputFrom(rawJudgement);

    const resolved = await resolveStructuredPromptRoute({
      routedPrompt,
      routeInstructionRequest,
      generateStructuredOutput,
      routingContext,
      content: 'Edit files',
      workspaceWriteAccess,
      requestRef: routedPrompt.requestRef(),
      model: 'gpt-test',
      providerId: 'openai',
    });

    expect(routeInstructionRequest.conduct).toHaveBeenCalledWith(
      expect.objectContaining({
        content: 'Edit files',
        workspacePath: '/workspace',
        hasWriteAccess: false,
        requestRefId: 'req-1',
        contextRefKinds: ['workspace_file'],
        providerId: 'openai',
        modelId: 'gpt-test',
        structuredJudgement: expect.objectContaining({
          primaryIntent: 'edit_workspace',
        }),
      }),
    );
    expect(JSON.stringify(generateStructuredOutput.conductSpy.mock.calls)).not.toContain(
      'opaque-authority-ref-1',
    );
    expect(JSON.stringify(routeInstructionRequest.conduct.mock.calls)).not.toContain(
      'opaque-authority-ref-1',
    );
    expect(resolved.route()).toBe('workspace_edit_plan');
    expect(resolved.structuredRouteDecision()).toMatchObject({
      kind: 'selected',
      route: 'workspace_edit_plan',
      routeSnapshot: {
        id: 'route-structured',
      },
    });
  });

  it('keeps deterministic route with fallback decision when LLM judgement fails', async () => {
    const workspaceWriteAccess = workspaceWriteAccessEvidence();
    const routedPrompt = RoutedPromptRequest.from(
      routedOutput({
        contractId: 'deterministic',
      }),
    );
    const routeInstructionRequest = { conduct: vi.fn() };
    const rawJudgement = { primaryIntent: 'not-valid' };
    const generateStructuredOutput = structuredOutputFrom(rawJudgement);

    const resolved = await resolveStructuredPromptRoute({
      routedPrompt,
      routeInstructionRequest,
      generateStructuredOutput,
      routingContext,
      content: 'Edit files',
      workspaceWriteAccess,
      requestRef: routedPrompt.requestRef(),
    });

    expect(routeInstructionRequest.conduct).not.toHaveBeenCalled();
    expect(resolved.route()).toBe('model_response');
    expect(resolved.structuredRouteDecision()).toMatchObject({
      kind: 'fallback',
      routeSnapshot: {
        id: 'deterministic',
      },
      error: expect.stringContaining('primaryIntent'),
    });
  });
});
