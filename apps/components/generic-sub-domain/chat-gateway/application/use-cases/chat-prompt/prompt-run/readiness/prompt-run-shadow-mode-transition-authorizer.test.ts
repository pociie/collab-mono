import { describe, expect, it, vi } from 'vitest';
import type { EvaluatedRuntimeModeTransition } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  PromptRunShadowModeBindingSeed,
  PromptRunShadowModeFreshDerivationMaterial,
  PromptRunShadowModeFreshDerivationReceipt,
  PromptRunShadowModePreparedSuccessorGeneration,
  PromptRunShadowModeReservationChallenge,
  PromptRunShadowModeRunCancellationChallenge,
  PromptRunShadowModeTransitionReceipt,
} from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import { PromptRunShadowModeTransitionAuthorizer } from './prompt-run-shadow-mode-transition-authorizer.js';

const derivation = Object.freeze({}) as PromptRunShadowModeFreshDerivationReceipt;
const reservation = Object.freeze({}) as PromptRunShadowModeReservationChallenge;
const cancellation = Object.freeze({}) as PromptRunShadowModeRunCancellationChallenge;
const generation = Object.freeze({}) as PromptRunShadowModePreparedSuccessorGeneration;
const transitionReceipt = Object.freeze({}) as PromptRunShadowModeTransitionReceipt;
const successorSeed: PromptRunShadowModeBindingSeed = {
  schemaVersion: 1,
  mode: 'single_task',
  policyVersion: 'ai-execution-mode-catalog-v1',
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
  workspaceStatus: 'present_untrusted',
  budget: {
    contextTokenBudget: 8_000,
    costBudget: 1,
    workerBudget: 0,
    retryBudget: 0,
    loopBudget: 0,
    parallelismBudget: 1,
  },
  evidenceRefs: ['transition:owner'],
  zeroGrant: true,
  hardSafety: 'preserved',
  finalEdgeEnforcement: 'required',
};
const material: PromptRunShadowModeFreshDerivationMaterial = {
  generation,
  successorSeed,
  workspace: { status: 'present_untrusted', root: '/private/fresh-root' },
  reason: 'automatic_unprivileged',
  correlation: {
    originalRequestRefId: 'req-one',
    successorRequestRefId: 'req-two',
    successorTaskRefId: 'task-one',
    claimedPrincipal: {
      connectionId: 'connection-one',
      claimedTeamId: 'team-one',
      claimedUserId: 'user-one',
    },
    coordinationId: 'coordination-one',
    originalOrchestratorRunId: 'orchestrator-one',
    subAgentRunId: 'sub-agent-one',
  },
  evidenceRefs: ['transition:owner'],
};

function decision(
  overrides: Partial<EvaluatedRuntimeModeTransition> = {},
): EvaluatedRuntimeModeTransition {
  return {
    priorMode: 'loop',
    requestedMode: 'single_task',
    effectiveMode: 'single_task',
    decision: 'allow',
    reason: 'automatic_unprivileged',
    policyVersion: 'ai-execution-mode-catalog-v1',
    sessionState: 'active',
    capabilityDecision: successorSeed.capabilityDecision,
    budget: successorSeed.budget,
    checks: {
      contextReevaluated: true,
      capabilityReevaluated: true,
      budgetReevaluated: true,
      cancellationChecked: true,
      freshWorkerCostBudget: true,
    },
    evidenceRefs: ['transition:owner'],
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
    ...overrides,
  };
}

function harness(evaluated: EvaluatedRuntimeModeTransition = decision()) {
  const conduct = vi.fn(() => evaluated);
  const issue = vi.fn(input => {
    expect(input.challenge).toBe(reservation);
    expect(input.correlation).toBe(material.correlation);
    expect(
      input.evaluate({
        priorMode: 'loop',
        sessionState: 'active',
      }),
    ).toEqual({
      decision: evaluated,
      successorSeed,
      successorOrchestratorRunId: 'orchestrator-two',
    });
    return transitionReceipt;
  });
  const claim = vi.fn((receipt, accept) => {
    expect(receipt).toBe(derivation);
    return accept(material);
  });
  const evaluateCancellation = vi.fn((challenge, expected, accept) => {
    expect(challenge).toBe(cancellation);
    expect(expected).toEqual({ generation, correlation: material.correlation });
    return accept({
      cancellationChecked: true,
      successorOrchestratorRunId: 'orchestrator-two',
    });
  });
  return {
    conduct,
    issue,
    authorizer: new PromptRunShadowModeTransitionAuthorizer(
      { conduct },
      { claim },
      { evaluate: evaluateCancellation },
      { issue },
    ),
  };
}

describe('PromptRunShadowModeTransitionAuthorizer', () => {
  it('accepts only three opaque proofs and derives every Runtime fact from their owners', () => {
    const subject = harness();
    expect(subject.authorizer.authorize({ derivation, reservation, cancellation })).toBe(
      transitionReceipt,
    );
    expect(subject.conduct).toHaveBeenCalledWith({
      priorMode: 'loop',
      requestedMode: 'single_task',
      reason: 'automatic_unprivileged',
      policyVersion: 'ai-execution-mode-catalog-v1',
      sessionState: 'active',
      capabilityRequests: successorSeed.capabilityRequests,
      workspace: material.workspace,
      capabilityDecision: successorSeed.capabilityDecision,
      budget: successorSeed.budget,
      checks: {
        contextReevaluated: true,
        capabilityReevaluated: true,
        budgetReevaluated: true,
        cancellationChecked: true,
        freshWorkerCostBudget: true,
      },
      evidenceRefs: material.evidenceRefs,
    });
  });

  it('rejects caller-authored facts and surplus carrier material before claiming proofs', () => {
    const subject = harness();
    expect(() =>
      subject.authorizer.authorize({
        derivation,
        reservation,
        cancellation,
        reason: 'explicit_user_request',
      } as never),
    ).toThrow('authorization invalid');
    expect(subject.issue).not.toHaveBeenCalled();
  });

  it.each([
    decision({ decision: 'block', stopReason: 'capability_decision_blocks_transition' }),
    decision({ sessionState: 'cancelled' }),
    decision({ stopReason: 'capability_decision_blocks_transition' }),
    decision({ reason: 'explicit_user_request' }),
    decision({
      checks: {
        contextReevaluated: true,
        capabilityReevaluated: true,
        budgetReevaluated: true,
        cancellationChecked: false,
        freshWorkerCostBudget: true,
      },
    }),
  ])('mints no receipt for Runtime block, inactive, or stop output', evaluated => {
    const subject = harness(evaluated);
    expect(() => subject.authorizer.authorize({ derivation, reservation, cancellation })).toThrow(
      'Runtime transition denied',
    );
  });

  it('propagates Runtime throw without returning a receipt', () => {
    const issue = vi.fn(input =>
      input.evaluate({
        priorMode: 'loop',
        sessionState: 'active',
      }),
    );
    const authorizer = new PromptRunShadowModeTransitionAuthorizer(
      {
        conduct: vi.fn(() => {
          throw new Error('Runtime rejected material');
        }),
      },
      { claim: (_receipt, accept) => accept(material) },
      {
        evaluate: (_challenge, _expected, accept) =>
          accept({
            cancellationChecked: true,
            successorOrchestratorRunId: 'orchestrator-two',
          }),
      },
      { issue },
    );
    expect(() => authorizer.authorize({ derivation, reservation, cancellation })).toThrow(
      'Runtime rejected material',
    );
  });
});
