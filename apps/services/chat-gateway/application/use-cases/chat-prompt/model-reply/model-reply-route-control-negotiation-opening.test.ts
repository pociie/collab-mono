import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  PromptRouteControl,
} from '../prompt-route/index.js';
import {
  ModelReplyRouteControlNegotiationOpening,
} from './model-reply-route-control-negotiation-opening.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'hello',
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'hello',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: ['sub-1'],
  createdAt: 1,
};

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: '모델 응답 생성',
  purpose: 'answer',
  instruction: 'hello',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

describe('ModelReplyRouteControlNegotiationOpening', () => {
  it('opens route control surfaces for model reply with permission gates', () => {
    const client = { emit: vi.fn() };
    const runNegotiationSession = { conduct: vi.fn() };
    const negotiations = { open: vi.fn() };
    const runs = { emitRunTrace: vi.fn() };
    const clientPublisher = {
      negotiationSessionStarted: vi.fn(),
      coordinationRequested: vi.fn(),
    };
    const openRouteControlSurfaces = vi.fn();
    const routeControl = PromptRouteControl.fromRouteContract({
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
    });

    ModelReplyRouteControlNegotiationOpening.from({
      client,
      runNegotiationSession: runNegotiationSession as never,
      negotiations,
      runs,
      clientPublisher,
      openRouteControlSurfaces,
    }).open({
      requestRef,
      orchestratorRun,
      primaryRun: subAgentRun,
      routeControl,
    });

    expect(openRouteControlSurfaces).toHaveBeenCalledWith({
      runNegotiationSession,
      negotiations,
      runs,
      clientPublisher,
      client,
      requestRef,
      orchestratorRun,
      primaryRun: subAgentRun,
      routeControl,
      includePermissionGates: true,
    });
  });
});
