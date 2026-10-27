import { describe, expect, it } from 'vitest';
import type {
  AssessInitialRuntimeMode,
  DerivedRuntimeExecutionProfile,
  DeriveRuntimeExecutionProfile,
  EvaluatedExecutionModeTransitionReadiness,
  EvaluateExecutionModeTransitionReadiness,
  EvaluateExecutionModeTransitionReadinessInput,
  EvaluatedRuntimeModeTransition,
  EvaluateRuntimeModeTransition,
  NormalizedRuntimeWorkstreamCapability,
  NormalizeRuntimeWorkstreamCapability,
  ResolvedInitialExecutionEnvelope,
  ResolveInitialExecutionEnvelope,
  SelectOperatingShape,
} from '../inbound.js';
import { runtimeModeUseCases, type RuntimeModeUseCases } from '../composition/index.js';
import * as runtimeComposition from '../composition/index.js';
import { AssessInitialRuntimeModeUseCase } from '../application/assess-initial-runtime-mode.js';
import { DeriveRuntimeExecutionProfileUseCase } from '../application/derive-runtime-execution-profile.js';
import { EvaluateExecutionModeTransitionReadinessUseCase } from '../application/evaluate-execution-mode-transition-readiness.js';
import { EvaluateRuntimeModeTransitionUseCase } from '../application/evaluate-runtime-mode-transition.js';
import { NormalizeRuntimeWorkstreamCapabilityUseCase } from '../application/normalize-runtime-workstream-capability.js';
import { ResolveInitialExecutionEnvelopeUseCase } from '../application/resolve-initial-execution-envelope.js';
import { SelectOperatingShapeUseCase } from '../application/select-operating-shape.js';
import { decideCapabilityOwnerHardSafety } from '../domain/execution-routing/index.js';
import { runtimeOpaqueReferenceFrom } from '../domain/reference/runtime-opaque-reference.js';

describe('runtime mode composition collaboration surface', () => {
  it('exposes one deeply frozen closure-backed no-override use-case bundle', () => {
    const bundle: RuntimeModeUseCases = runtimeModeUseCases();
    const ports = [
      bundle.assessInitialRuntimeMode,
      bundle.deriveRuntimeExecutionProfile,
      bundle.evaluateExecutionModeTransitionReadiness,
      bundle.evaluateRuntimeModeTransition,
      bundle.normalizeRuntimeWorkstreamCapability,
      bundle.resolveInitialExecutionEnvelope,
      bundle.selectOperatingShape,
      bundle.executeBoundedModelLoop,
    ];

    expect(runtimeModeUseCases.length).toBe(0);
    expect(Object.isFrozen(bundle)).toBe(true);
    expect(Reflect.set(bundle, 'deriveRuntimeExecutionProfile', {})).toBe(false);
    expect(Object.keys(bundle)).toEqual([
      'assessInitialRuntimeMode',
      'deriveRuntimeExecutionProfile',
      'evaluateExecutionModeTransitionReadiness',
      'evaluateRuntimeModeTransition',
      'normalizeRuntimeWorkstreamCapability',
      'resolveInitialExecutionEnvelope',
      'selectOperatingShape',
      'executeBoundedModelLoop',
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

    expect(bundle.assessInitialRuntimeMode).not.toBeInstanceOf(AssessInitialRuntimeModeUseCase);
    expect(bundle.deriveRuntimeExecutionProfile).not.toBeInstanceOf(
      DeriveRuntimeExecutionProfileUseCase,
    );
    expect(bundle.evaluateExecutionModeTransitionReadiness).not.toBeInstanceOf(
      EvaluateExecutionModeTransitionReadinessUseCase,
    );
    expect(bundle.evaluateRuntimeModeTransition).not.toBeInstanceOf(
      EvaluateRuntimeModeTransitionUseCase,
    );
    expect(bundle.normalizeRuntimeWorkstreamCapability).not.toBeInstanceOf(
      NormalizeRuntimeWorkstreamCapabilityUseCase,
    );
    expect(bundle.resolveInitialExecutionEnvelope).not.toBeInstanceOf(
      ResolveInitialExecutionEnvelopeUseCase,
    );
    expect(bundle.selectOperatingShape).not.toBeInstanceOf(SelectOperatingShapeUseCase);
  });

  it('publishes only the bundle value and keeps implementations and policy private', () => {
    expect(runtimeComposition).toHaveProperty('runtimeModeUseCases', runtimeModeUseCases);
    expect(runtimeComposition).not.toHaveProperty('AssessInitialRuntimeModeUseCase');
    expect(runtimeComposition).not.toHaveProperty('DeriveRuntimeExecutionProfileUseCase');
    expect(runtimeComposition).not.toHaveProperty(
      'EvaluateExecutionModeTransitionReadinessUseCase',
    );
    expect(runtimeComposition).not.toHaveProperty('EvaluateRuntimeModeTransitionUseCase');
    expect(runtimeComposition).not.toHaveProperty('NormalizeRuntimeWorkstreamCapabilityUseCase');
    expect(runtimeComposition).not.toHaveProperty('ResolveInitialExecutionEnvelopeUseCase');
    expect(runtimeComposition).not.toHaveProperty('SelectOperatingShapeUseCase');
    expect(runtimeComposition).not.toHaveProperty('EffectiveExecutionEnvelopePolicy');
    expect(runtimeComposition).not.toHaveProperty('ExecutionModeTransitionReadinessPolicy');
    expect(runtimeComposition).not.toHaveProperty('RuntimeInitialModeAssessmentPolicy');
    expect(runtimeComposition).not.toHaveProperty('RuntimeModePolicyCatalog');
    expect(runtimeComposition).not.toHaveProperty('RuntimeModeTransitionPolicy');
  });

  it('exposes deterministic operating-shape selection through the inbound conduct port', () => {
    const select: SelectOperatingShape = runtimeModeUseCases().selectOperatingShape;

    expect(select.conduct({
      sessionControl: { requestedActions: [], evidenceRefs: [] },
      collaboration: {
        assignmentCount: 0,
        specialistCount: 0,
        independentValidatorCount: 0,
        branchCount: 0,
        leadCount: 0,
        aggregationRequirement: 'not_required',
        evidenceRefs: [],
      },
      iteration: {
        checkpointed: false,
        iterative: false,
        multiPhase: false,
        stopConditionRefs: [],
        evidenceRefs: [],
      },
      boundedTask: { evidenceRefs: [] },
      inspection: { evidenceBacked: true, mutationIntent: 'none', evidenceRefs: ['evidence:chat'] },
      directResponse: {
        eligible: false,
        requiresExecutionState: false,
        requiresEffect: false,
        evidenceRefs: [],
      },
    })).toMatchObject({
      status: 'resolved',
      recommendedCandidate: 'investigation',
      authorityEffect: 'none',
    });
  });

  it('sequences deterministic initial assessment, effective envelope, and safe readiness', () => {
    const bundle = runtimeModeUseCases();
    const assess: AssessInitialRuntimeMode = bundle.assessInitialRuntimeMode;
    const resolve: ResolveInitialExecutionEnvelope = bundle.resolveInitialExecutionEnvelope;
    const evaluateReadiness: EvaluateExecutionModeTransitionReadiness =
      bundle.evaluateExecutionModeTransitionReadiness;
    const assessment = assess.conduct({
      signals: [
        {
          kind: 'clarification_or_explanation',
          originKind: 'explicit_user_request',
          evidenceRef: 'evidence:composition.initial-assessment',
        },
      ],
    });
    const capabilityOwnerDecision = decideCapabilityOwnerHardSafety({
      sliceRef: 'slice:composition.initial-envelope',
      boundedOutcomeRef: 'outcome:composition.initial-envelope',
      requestFacts: [],
      ownerDecisionFacts: [],
      hardSafetyFacts: [],
      evaluationEvidenceRefs: ['evidence:composition.capability-owner'],
    });
    const envelope: ResolvedInitialExecutionEnvelope = resolve.conduct({
      initialModeAssessment: assessment,
      capabilityOwnerDecision,
      budgetAvailability: {
        contextTokenBudget: 4_000,
        costBudget: 1,
        workerBudget: 0,
        retryBudget: 0,
        loopBudget: 0,
        parallelismBudget: 1,
      },
    });

    expect(assessment).toMatchObject({
      status: 'candidate_selected',
      selectedInitialMode: 'communication',
      zeroGrant: true,
    });
    expect(envelope).toMatchObject({
      outcome: 'effective',
      selectedMode: 'communication',
      authorityEffect: 'none',
      runtimeEffect: 'none',
      zeroGrant: true,
    });
    if (envelope.outcome !== 'effective' || envelope.selectedMode !== 'communication') {
      throw new Error('expected deterministic communication envelope');
    }

    const readiness: EvaluatedExecutionModeTransitionReadiness = evaluateReadiness.conduct(
      safeCheckpointReadinessInput(envelope, 'communication'),
    );

    expect(readiness).toMatchObject({
      outcome: 'allow',
      policyCode: 'transition_ready',
      currentMode: 'communication',
      targetMode: 'investigation',
      decisionAction: 'promote_adjacent',
      authorityEffect: 'none',
      runtimeEffect: 'none',
      zeroGrant: true,
    });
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

function safeCheckpointReadinessInput(
  currentEnvelope: Extract<ResolvedInitialExecutionEnvelope, { readonly outcome: 'effective' }>,
  currentMode: 'communication',
): EvaluateExecutionModeTransitionReadinessInput {
  const ref = runtimeOpaqueReferenceFrom;
  const sessionRef = ref('session:composition.sequence');
  const envelopeDecisionRef = ref('decision:composition.envelope.current');
  const executionContextRef = ref('context:composition.execution.current');
  const checkpointRef = ref('lifecycle:composition.checkpoint.accepted');

  return {
    currentEnvelope: {
      envelopeDecisionRef,
      sessionRef,
      outcome: currentEnvelope.outcome,
      selectedMode: currentMode,
      requiredActionRefs: [],
      authorityEffect: currentEnvelope.authorityEffect,
      runtimeEffect: currentEnvelope.runtimeEffect,
      zeroGrant: currentEnvelope.zeroGrant,
      hardSafety: currentEnvelope.hardSafety,
      finalEdgeEnforcement: currentEnvelope.finalEdgeEnforcement,
    },
    executionContext: {
      executionContextRef,
      sessionRef,
      envelopeDecisionRef,
      currentMode,
    },
    checkpoint: {
      checkpointRef,
      checkpointKind: 'validation',
      acceptance: 'accepted',
      safety: 'safe',
      sessionRef,
      executionContextRef,
      sessionRevision: 3,
      projectionRevision: 5,
      evidenceRefs: [ref('evidence:composition.checkpoint.accepted')],
    },
    candidateEnvelope: {
      envelopeDecisionRef: ref('decision:composition.envelope.candidate'),
      sessionRef,
      resolutionCheckpointRef: checkpointRef,
      resolutionSessionRevision: 3,
      resolutionProjectionRevision: 5,
      outcome: 'effective',
      selectedMode: 'investigation',
      requiredActionRefs: [],
      authorityEffect: 'none',
      runtimeEffect: 'none',
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    },
    currentSessionRevision: 3,
    expectedSessionRevision: 3,
    currentProjectionRevision: 5,
    expectedProjectionRevision: 5,
    evidenceRefs: [ref('evidence:composition.transition.request')],
  };
}
