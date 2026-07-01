import { describe, expect, it } from 'vitest';
import type {
  LlmRouteJudgement,
} from '@collab/feature-conversation/read-model';
import type {
  PromptRunStructuredRouterGate,
  PromptRunRoutingRouteSnapshot,
} from '../index.js';
import {
  PromptRunRoutingDecisionProjection,
  PromptRunStructuredRoutingSettlement,
  PromptRunStructuredRouterPolicy,
} from '../index.js';

const routeSnapshot: PromptRunRoutingRouteSnapshot = {
  id: 'route-1',
  routeKind: 'workspace_edit_plan',
  topology: 'orchestrator_worker',
  classifier: 'llm_structured',
  confidence: 0.86,
  evidenceRefs: ['evidence-1'],
  policyRuleIds: ['rule-1'],
};

const judgement: LlmRouteJudgement = {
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
  recommendedModelTier: 'default',
  confidence: 0.86,
  reasoning: 'The user asks to edit workspace files.',
};

describe('PromptRunRoutingDecisionProjection', () => {
  it('projects successful structured router decisions into routing traces', () => {
    expect(PromptRunRoutingDecisionProjection.structuredRouterTrace({
      runId: 'orch-1',
      runKind: 'orchestrator',
      decision: {
        kind: 'selected',
        route: 'workspace_edit_plan',
        routeSnapshot,
        judgement,
        signalProfile: { confidence: 0.8 },
      },
    })).toMatchObject({
      runId: 'orch-1',
      runKind: 'orchestrator',
      type: 'routing_decision',
      status: 'success',
      summary: 'LLM structured router selected workspace_edit_plan via orchestrator_worker.',
      detail: {
        judgement,
        signalProfile: { confidence: 0.8 },
        routeSnapshot,
      },
    });
  });

  it('projects structured router failures as deterministic fallback traces', () => {
    expect(PromptRunRoutingDecisionProjection.structuredRouterTrace({
      runId: 'orch-1',
      runKind: 'orchestrator',
      decision: {
        kind: 'fallback',
        routeSnapshot,
        error: 'invalid JSON',
      },
    })).toMatchObject({
      type: 'routing_decision',
      status: 'failed',
      summary: 'LLM structured router failed; deterministic route contract is used.',
      detail: {
        error: 'invalid JSON',
        routeSnapshot,
      },
    });
  });
});

describe('PromptRunStructuredRouterPolicy', () => {
  const consultationStep = (gate: PromptRunStructuredRouterGate) =>
    PromptRunStructuredRouterPolicy.from(gate).consultationState().step();

  it('skips structured routing for terminal/status decisions and denied write policy', () => {
    expect(consultationStep({
      routeKind: 'model_response',
      intentKind: 'status_requested',
      writePermission: 'allowed',
      confidence: 0.1,
    })).toEqual({ kind: 'skip' });
    expect(consultationStep({
      routeKind: 'model_response',
      intentKind: 'answer',
      writePermission: 'denied',
      confidence: 0.1,
    })).toEqual({ kind: 'skip' });
    expect(consultationStep({
      routeKind: 'status_query',
      intentKind: 'answer',
      writePermission: 'allowed',
      confidence: 0.1,
    })).toEqual({ kind: 'skip' });
  });

  it('uses structured routing for uncertain model responses and non-model routes', () => {
    expect(consultationStep({
      routeKind: 'model_response',
      intentKind: 'answer',
      writePermission: 'allowed',
      confidence: 0.94,
    })).toEqual({ kind: 'consult' });
    expect(consultationStep({
      routeKind: 'workspace_edit_plan',
      intentKind: 'edit_workspace',
      writePermission: 'allowed',
      confidence: 0.99,
    })).toEqual({ kind: 'consult' });
    expect(consultationStep({
      routeKind: 'model_response',
      intentKind: 'answer',
      writePermission: 'allowed',
      confidence: 0.95,
    })).toEqual({ kind: 'skip' });
  });
});

describe('PromptRunStructuredRoutingSettlement', () => {
  it('settles selected and fallback structured routing outcomes', () => {
    const settlement = PromptRunStructuredRoutingSettlement.fromDeterministicRoute({
      deterministicOutput: { route: 'model_response' },
      deterministicRouteSnapshot: {
        ...routeSnapshot,
        id: 'deterministic-route',
        routeKind: 'model_response',
      },
      gate: {
        routeKind: 'model_response',
        intentKind: 'answer',
        writePermission: 'allowed',
        confidence: 0.7,
      },
    });

    expect(settlement.consultationState().step()).toEqual({ kind: 'consult' });
    expect(settlement.selectStructuredRoute({
      selectedRoute: {
        output: { route: 'workspace_edit_plan' },
        route: 'workspace_edit_plan',
        routeSnapshot,
        signalProfile: { source: 'llm' },
      },
      judgement,
    })).toEqual({
      output: { route: 'workspace_edit_plan' },
      decision: {
        kind: 'selected',
        route: 'workspace_edit_plan',
        routeSnapshot,
        judgement,
        signalProfile: { source: 'llm' },
      },
    });
    expect(settlement.fallback('invalid JSON')).toEqual({
      output: { route: 'model_response' },
      decision: {
        kind: 'fallback',
        routeSnapshot: {
          ...routeSnapshot,
          id: 'deterministic-route',
          routeKind: 'model_response',
        },
        error: 'invalid JSON',
      },
    });
  });

  it('settles structured judgement results into selected or fallback outcomes', () => {
    const settlement = PromptRunStructuredRoutingSettlement.fromDeterministicRoute({
      deterministicOutput: { route: 'model_response' },
      deterministicRouteSnapshot: {
        ...routeSnapshot,
        id: 'deterministic-route',
        routeKind: 'model_response',
      },
      gate: {
        routeKind: 'model_response',
        intentKind: 'answer',
        writePermission: 'allowed',
        confidence: 0.7,
      },
    });

    expect(settlement.settleJudgement({
      judgementResult: { ok: true, judgement },
      selectedRouteFor: selectedJudgement => ({
        output: { route: 'workspace_edit_plan', selectedJudgement },
        route: 'workspace_edit_plan',
        routeSnapshot,
        signalProfile: { source: 'llm' },
      }),
    })).toEqual({
      output: { route: 'workspace_edit_plan', selectedJudgement: judgement },
      decision: {
        kind: 'selected',
        route: 'workspace_edit_plan',
        routeSnapshot,
        judgement,
        signalProfile: { source: 'llm' },
      },
    });

    expect(settlement.settleJudgement({
      judgementResult: { ok: false, error: 'invalid JSON' },
      selectedRouteFor: () => {
        throw new Error('selectedRouteFor should not be called');
      },
    })).toEqual({
      output: { route: 'model_response' },
      decision: {
        kind: 'fallback',
        routeSnapshot: {
          ...routeSnapshot,
          id: 'deterministic-route',
          routeKind: 'model_response',
        },
        error: 'invalid JSON',
      },
    });
  });
});
