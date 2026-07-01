import { describe, expect, it } from 'vitest';
import {
  PromptRunStructuredRouteJudgement,
} from '../index.js';

const rawJudgement = {
  primaryIntent: 'edit_workspace',
  workflowTopology: 'orchestrator_worker',
  actionAuthority: 'write_after_approval',
  complexity: 'compound',
  risk: 'medium',
  needsHumanDecision: true,
  needsMoreContext: false,
  selectedAgentIds: ['planner', 3, 'reviewer'],
  requiredCapabilities: ['workspace_edit', undefined],
  requiredContextKinds: ['file', false],
  recommendedModelTier: 'strong',
  confidence: 1.5,
  reasoning: 'x'.repeat(1_050),
};

describe('PromptRunStructuredRouteJudgement', () => {
  it('normalizes raw LLM output into a bounded structured route judgement', () => {
    expect(PromptRunStructuredRouteJudgement.fromRaw(rawJudgement).snapshot()).toEqual({
      primaryIntent: 'edit_workspace',
      workflowTopology: 'orchestrator_worker',
      actionAuthority: 'write_after_approval',
      complexity: 'compound',
      risk: 'medium',
      needsHumanDecision: true,
      needsMoreContext: false,
      selectedAgentIds: ['planner', 'reviewer'],
      requiredCapabilities: ['workspace_edit'],
      requiredContextKinds: ['file'],
      recommendedModelTier: 'strong',
      confidence: 1,
      reasoning: 'x'.repeat(1_000),
    });
  });

  it('rejects non-object or invalid enum judgement payloads', () => {
    expect(() => PromptRunStructuredRouteJudgement.fromRaw(undefined))
      .toThrow('Structured router returned a non-object judgement.');
    expect(() => PromptRunStructuredRouteJudgement.fromRaw({
      ...rawJudgement,
      workflowTopology: 'freeform',
    })).toThrow('Structured router returned invalid workflowTopology.');
  });

  it('defaults optional free-form fields without weakening route invariants', () => {
    expect(PromptRunStructuredRouteJudgement.fromRaw({
      ...rawJudgement,
      confidence: Number.NaN,
      reasoning: undefined,
      selectedAgentIds: undefined,
    }).snapshot()).toEqual(expect.objectContaining({
      confidence: 0.5,
      reasoning: 'Structured router did not provide reasoning.',
      selectedAgentIds: [],
    }));
  });
});
