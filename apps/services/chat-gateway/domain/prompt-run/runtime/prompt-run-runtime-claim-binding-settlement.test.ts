import { describe, expect, it } from 'vitest';
import {
  PromptRunRuntimeClaimBindingSettlement,
} from './prompt-run-runtime-claim-binding-settlement.js';

describe('PromptRunRuntimeClaimBindingSettlement', () => {
  it('projects orchestrator patch and reasoning payload from runtime claim readiness', () => {
    const readiness = {
      runtimeRoute: 'model_response',
      runtimeClaim: {
        reason: 'model reply',
        flowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        workAreaIds: ['general'],
      },
      primaryFlowId: 'flow-1',
      boundFlowIds: ['flow-1'],
      reasoning: {
        message: 'Responder claimed this run.',
        trace: {
          runId: 'orch-1',
          runKind: 'orchestrator',
          type: 'reasoning_delta',
          summary: 'runtime claim',
        },
      },
    };

    const settlement = PromptRunRuntimeClaimBindingSettlement.from(readiness as never);

    expect(settlement.orchestratorPatch()).toEqual({
      boundFlowIds: ['flow-1'],
    });
    expect(settlement.reasoningMessage()).toBe('Responder claimed this run.');
    expect(settlement.reasoningTrace()).toBe(readiness.reasoning.trace);
    expect(settlement.bindingImpact()).toEqual({
      orchestratorPatch: {
        boundFlowIds: ['flow-1'],
      },
      reasoningMessage: 'Responder claimed this run.',
      reasoningTrace: readiness.reasoning.trace,
    });
  });
});
