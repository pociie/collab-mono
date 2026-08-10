import { describe, expect, it } from 'vitest';
import type {
  DerivedRuntimeExecutionProfile,
  DeriveRuntimeExecutionProfile,
  EvaluatedRuntimeModeTransition,
  EvaluateRuntimeModeTransition,
  NormalizedRuntimeWorkstreamCapability,
  NormalizeRuntimeWorkstreamCapability,
} from '../inbound.js';
import { runtimeModeUseCases, type RuntimeModeUseCases } from '../composition/index.js';
import * as runtimeComposition from '../composition/index.js';
import { DeriveRuntimeExecutionProfileUseCase } from '../application/derive-runtime-execution-profile.js';
import { EvaluateRuntimeModeTransitionUseCase } from '../application/evaluate-runtime-mode-transition.js';
import { NormalizeRuntimeWorkstreamCapabilityUseCase } from '../application/normalize-runtime-workstream-capability.js';

describe('runtime mode composition collaboration surface', () => {
  it('exposes one deeply frozen closure-backed no-override use-case bundle', () => {
    const bundle: RuntimeModeUseCases = runtimeModeUseCases();
    const ports = [
      bundle.deriveRuntimeExecutionProfile,
      bundle.evaluateRuntimeModeTransition,
      bundle.normalizeRuntimeWorkstreamCapability,
    ];

    expect(runtimeModeUseCases.length).toBe(0);
    expect(Object.isFrozen(bundle)).toBe(true);
    expect(Reflect.set(bundle, 'deriveRuntimeExecutionProfile', {})).toBe(false);
    expect(Object.keys(bundle)).toEqual([
      'deriveRuntimeExecutionProfile',
      'evaluateRuntimeModeTransition',
      'normalizeRuntimeWorkstreamCapability',
    ]);

    for (const port of ports) {
      expect(Object.isFrozen(port)).toBe(true);
      expect(Reflect.ownKeys(port)).toEqual(['conduct']);
      expect(Reflect.set(port, 'conduct', () => undefined)).toBe(false);
      expect(Reflect.set(port, 'catalog', {})).toBe(false);
      expect(Reflect.set(port, 'policy', {})).toBe(false);
      expect(Reflect.get(port, 'catalog')).toBeUndefined();
      expect(Reflect.get(port, 'policy')).toBeUndefined();
      expect(Reflect.getPrototypeOf(port)).toBe(Object.prototype);
      expect(Reflect.get(port, 'constructor')).toBe(Object);
    }

    expect(bundle.deriveRuntimeExecutionProfile).not.toBeInstanceOf(
      DeriveRuntimeExecutionProfileUseCase,
    );
    expect(bundle.evaluateRuntimeModeTransition).not.toBeInstanceOf(
      EvaluateRuntimeModeTransitionUseCase,
    );
    expect(bundle.normalizeRuntimeWorkstreamCapability).not.toBeInstanceOf(
      NormalizeRuntimeWorkstreamCapabilityUseCase,
    );
  });

  it('publishes only the bundle value and keeps implementations and policy private', () => {
    expect(runtimeComposition).toHaveProperty('runtimeModeUseCases', runtimeModeUseCases);
    expect(runtimeComposition).not.toHaveProperty('DeriveRuntimeExecutionProfileUseCase');
    expect(runtimeComposition).not.toHaveProperty('EvaluateRuntimeModeTransitionUseCase');
    expect(runtimeComposition).not.toHaveProperty('NormalizeRuntimeWorkstreamCapabilityUseCase');
    expect(runtimeComposition).not.toHaveProperty('RuntimeModePolicyCatalog');
    expect(runtimeComposition).not.toHaveProperty('RuntimeModeTransitionPolicy');
  });

  it('derives and transitions through inbound port roles without reconstructing policy', () => {
    const bundle = runtimeModeUseCases();
    const derive: DeriveRuntimeExecutionProfile = bundle.deriveRuntimeExecutionProfile;
    const transition: EvaluateRuntimeModeTransition = bundle.evaluateRuntimeModeTransition;
    const target: DerivedRuntimeExecutionProfile = derive.conduct({
      mode: 'single_task',
      capabilityRequests: [],
    });

    const decision: EvaluatedRuntimeModeTransition = transition.conduct({
      priorMode: 'communication',
      requestedMode: target.execution.mode,
      reason: 'explicit_user_request',
      policyVersion: target.execution.policyVersion,
      sessionState: 'active',
      capabilityRequests: target.execution.capabilityRequests,
      workspace: target.workspace,
      capabilityDecision: target.capabilityDecision,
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
      evidenceRefs: ['transition:communication:single_task'],
    });

    expect(target).toMatchObject({
      execution: { mode: 'single_task' },
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    });
    expect(decision).toMatchObject({
      priorMode: 'communication',
      requestedMode: 'single_task',
      effectiveMode: 'single_task',
      decision: 'allow',
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    });
  });

  it('normalizes only through the fixed legacy capability-field boundary', () => {
    const normalize: NormalizeRuntimeWorkstreamCapability =
      runtimeModeUseCases().normalizeRuntimeWorkstreamCapability;
    const result: NormalizedRuntimeWorkstreamCapability = normalize.conduct({
      value: 'front',
    });

    expect(result).toEqual({
      source: 'legacy_capability_field',
      policyVersion: 'ai-execution-mode-catalog-v1',
      classification: 'legacy_alias',
      canonicalWorkstream: 'frontend_implementation',
      deprecated: true,
      zeroGrant: true,
    });
    expect(Object.isFrozen(result)).toBe(true);
  });
});
