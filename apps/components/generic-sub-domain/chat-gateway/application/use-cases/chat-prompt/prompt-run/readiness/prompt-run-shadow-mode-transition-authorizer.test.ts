import { describe, expect, it, vi } from 'vitest';
import type { EvaluatedRuntimeModeTransition } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  PromptRunShadowModeBindingHandle,
  PromptRunShadowModeBindingSeed,
  PromptRunShadowModeBindingSeedReceipt,
  PromptRunShadowModeTransitionReceipt,
} from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import { PromptRunShadowModeTransitionAuthorizer } from './prompt-run-shadow-mode-transition-authorizer.js';

const handle = Object.freeze({}) as PromptRunShadowModeBindingHandle;
const successorSeedReceipt = Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt;
const transitionReceipt = Object.freeze({}) as PromptRunShadowModeTransitionReceipt;
const successorSeed: PromptRunShadowModeBindingSeed = {
  schemaVersion: 1,
  mode: 'single_task',
  policyVersion: 'runtime-mode-policy-v1',
  workstreams: ['implementation'],
  capabilityRequests: [],
  capabilityDecision: {
    decision: 'allow',
    allowedCapabilityIds: [],
    degradedCapabilityIds: [],
    deniedCapabilityIds: [],
    requiredActions: [],
    zeroGrant: true,
  },
  workspaceStatus: 'not_requested',
  budget: {
    contextTokenBudget: 8_000,
    costBudget: 1,
    workerBudget: 0,
    retryBudget: 0,
    loopBudget: 0,
    parallelismBudget: 1,
  },
  evidenceRefs: ['transition:allow'],
  zeroGrant: true,
  hardSafety: 'preserved',
  finalEdgeEnforcement: 'required',
};
const seedClaimant = {
  claim: <T>(
    _receipt: PromptRunShadowModeBindingSeedReceipt,
    accept: (seed: PromptRunShadowModeBindingSeed) => T,
  ): T => accept(successorSeed),
};
const authorizationInput = {
  handle,
  expectedRevision: 3,
  reservationId: 'shadow-reservation-1',
  priorMode: 'loop',
  reason: 'explicit_user_request',
  sessionState: 'active',
  workspace: { status: 'not_requested' },
  checks: {
    contextReevaluated: true,
    capabilityReevaluated: true,
    budgetReevaluated: true,
    cancellationChecked: true,
    freshWorkerCostBudget: true,
  },
  evidenceRefs: ['transition:allow'],
  successorSeedReceipt,
} as const;

function decision(
  overrides: Partial<EvaluatedRuntimeModeTransition> = {},
): EvaluatedRuntimeModeTransition {
  return {
    priorMode: 'loop',
    requestedMode: 'single_task',
    effectiveMode: 'single_task',
    decision: 'allow',
    reason: 'explicit_user_request',
    policyVersion: 'runtime-mode-policy-v1',
    sessionState: 'active',
    capabilityDecision: {
      decision: 'allow',
      allowedCapabilityIds: [],
      degradedCapabilityIds: [],
      deniedCapabilityIds: [],
      requiredActions: [],
      zeroGrant: true,
    },
    budget: {
      contextTokenBudget: 8_000,
      costBudget: 1,
      workerBudget: 0,
      retryBudget: 0,
      loopBudget: 0,
      parallelismBudget: 1,
    },
    checks: {
      contextReevaluated: true,
      capabilityReevaluated: true,
      budgetReevaluated: true,
      cancellationChecked: true,
      freshWorkerCostBudget: true,
    },
    evidenceRefs: ['transition:allow'],
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
    ...overrides,
  };
}

describe('PromptRunShadowModeTransitionAuthorizer', () => {
  it('calls the existing Runtime evaluator before forwarding its exact result to the issuer', () => {
    const evaluated = decision();
    const conduct = vi.fn(() => evaluated);
    const issue = vi.fn(() => transitionReceipt);
    const authorizer = new PromptRunShadowModeTransitionAuthorizer({ conduct }, seedClaimant, {
      issue,
    });

    expect(authorizer.authorize(authorizationInput)).toBe(transitionReceipt);
    expect(conduct).toHaveBeenCalledOnce();
    expect(conduct).toHaveBeenCalledWith({
      priorMode: 'loop',
      requestedMode: 'single_task',
      reason: 'explicit_user_request',
      policyVersion: 'runtime-mode-policy-v1',
      sessionState: 'active',
      capabilityRequests: successorSeed.capabilityRequests,
      workspace: { status: 'not_requested' },
      capabilityDecision: successorSeed.capabilityDecision,
      budget: successorSeed.budget,
      checks: authorizationInput.checks,
      evidenceRefs: ['transition:allow'],
    });
    expect(issue).toHaveBeenCalledWith({
      handle,
      expectedRevision: 3,
      reservationId: 'shadow-reservation-1',
      decision: evaluated,
      successorSeed,
    });
  });

  it.each([
    decision({ decision: 'block', stopReason: 'capability_decision_blocks_transition' }),
    decision({ sessionState: 'cancelled' }),
  ])('mints no receipt for a denied or inactive Runtime result', evaluated => {
    const issue = vi.fn(() => transitionReceipt);
    const authorizer = new PromptRunShadowModeTransitionAuthorizer(
      { conduct: vi.fn(() => evaluated) },
      seedClaimant,
      { issue },
    );

    expect(() => authorizer.authorize(authorizationInput)).toThrow('Runtime transition denied');
    expect(issue).not.toHaveBeenCalled();
  });

  it('mints no receipt when Runtime evaluation throws', () => {
    const issue = vi.fn(() => transitionReceipt);
    const authorizer = new PromptRunShadowModeTransitionAuthorizer(
      {
        conduct: vi.fn(() => {
          throw new Error('Runtime rejected material');
        }),
      },
      seedClaimant,
      { issue },
    );

    expect(() => authorizer.authorize(authorizationInput)).toThrow('Runtime rejected material');
    expect(issue).not.toHaveBeenCalled();
  });

  it('rejects workspace drift and surplus carrier material before Runtime evaluation', () => {
    const conduct = vi.fn(() => decision());
    const issue = vi.fn(() => transitionReceipt);
    const authorizer = new PromptRunShadowModeTransitionAuthorizer({ conduct }, seedClaimant, {
      issue,
    });

    expect(() =>
      authorizer.authorize({
        ...authorizationInput,
        workspace: { status: 'unavailable' },
      }),
    ).toThrow('workspace invalid');
    expect(() =>
      authorizer.authorize({
        ...authorizationInput,
        prompt: 'forbidden',
      } as never),
    ).toThrow('authorization invalid');
    expect(conduct).not.toHaveBeenCalled();
    expect(issue).not.toHaveBeenCalled();
  });
});
