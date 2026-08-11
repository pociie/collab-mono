import {
  RuntimeModeContractError,
  RuntimeModePolicyCatalog,
  validateRuntimeInitialModeAssessmentSnapshot,
  type HarnessExecutionMode,
  type RuntimeInitialModeAssessmentReason,
  type RuntimeInitialModeAssessmentSnapshot,
  type RuntimeInitialModeCandidateDisposition,
  type RuntimeModeCandidateProducer,
  type RuntimeModeBudgetSnapshot,
  type RuntimeCapabilityDecisionSnapshot,
  type RuntimeModePolicyVersion,
} from '../execution-mode/index.js';
import {
  validateCapabilityOwnerHardSafetyDecisionSnapshot,
  type CapabilityOwnerHardSafetyDecision,
  type CapabilityOwnerHardSafetyEvaluation,
} from './capability-owner-hard-safety-decision-policy.js';
import type {
  RoutingCapabilityDecision,
  RoutingCapabilityRequest,
} from './routing-domain-contract.js';
import { ROUTING_CAPABILITY_IDS, type RoutingCapabilityId } from './routing-vocabulary.js';

export const INITIAL_EXECUTION_ENVELOPE_OUTCOMES = Object.freeze([
  'effective',
  'degraded',
  'require_context',
  'require_approval',
  'blocked',
] as const);

export type InitialExecutionEnvelopeOutcome = (typeof INITIAL_EXECUTION_ENVELOPE_OUTCOMES)[number];

export interface InitialExecutionBudgetAvailability extends RuntimeModeBudgetSnapshot {}

export type InitialExecutionBudgetDimension = keyof RuntimeModeBudgetSnapshot;

export interface InitialExecutionAssessmentProvenance {
  readonly reason: RuntimeInitialModeAssessmentReason;
  readonly candidateDisposition: RuntimeInitialModeCandidateDisposition;
  readonly candidateMode?: HarnessExecutionMode;
  readonly candidateProducer?: RuntimeModeCandidateProducer;
  readonly candidateConfidence?: number;
  readonly selectionEvidenceRefs: readonly string[];
  readonly candidateEvidenceRefs: readonly string[];
  readonly advisoryEvidenceRefs: readonly string[];
  readonly excludedEvidenceRefs: readonly string[];
  readonly policyVersion: RuntimeModePolicyVersion;
  readonly selectionSource: 'deterministic_observable_signals';
}

export interface InitialExecutionCapabilityDecisionProvenance {
  readonly sliceRef: string;
  readonly boundedOutcomeRef: string;
  readonly evaluationEvidenceRefs: readonly string[];
}

export interface InitialExecutionBudgetDecisionProjection {
  readonly catalogMaximum: RuntimeModeBudgetSnapshot;
  readonly suppliedAvailability: RuntimeModeBudgetSnapshot;
  readonly effective: RuntimeModeBudgetSnapshot;
  readonly narrowedDimensions: readonly InitialExecutionBudgetDimension[];
}

export interface EffectiveExecutionEnvelopePolicyInput {
  readonly initialModeAssessment: RuntimeInitialModeAssessmentSnapshot;
  readonly capabilityOwnerDecision?: CapabilityOwnerHardSafetyDecision;
  readonly budgetAvailability?: InitialExecutionBudgetAvailability;
}

interface InitialExecutionEnvelopeResolutionBase {
  readonly outcome: InitialExecutionEnvelopeOutcome;
  readonly requiredActionRefs: readonly string[];
  readonly assessmentProvenance: InitialExecutionAssessmentProvenance;
  readonly capabilityDecisionProvenance?: InitialExecutionCapabilityDecisionProvenance;
  readonly policyVersion: RuntimeModePolicyVersion;
  readonly authoritySource: 'capability_owner_policy';
  readonly authorityEffect: 'none';
  readonly runtimeEffect: 'none';
  readonly zeroGrant: true;
  readonly hardSafety: 'preserved';
  readonly finalEdgeEnforcement: 'required';
}

export interface EffectiveInitialExecutionEnvelopeResolution extends InitialExecutionEnvelopeResolutionBase {
  readonly outcome: 'effective';
  readonly selectedMode: HarnessExecutionMode;
  readonly budget: RuntimeModeBudgetSnapshot;
  readonly budgetDecision: InitialExecutionBudgetDecisionProjection;
  readonly capabilityDecisions: readonly RoutingCapabilityDecision[];
  readonly requiredActionRefs: readonly string[];
}

export interface DegradedInitialExecutionEnvelopeResolution extends InitialExecutionEnvelopeResolutionBase {
  readonly outcome: 'degraded';
  readonly selectedMode: HarnessExecutionMode;
  readonly budget: RuntimeModeBudgetSnapshot;
  readonly budgetDecision: InitialExecutionBudgetDecisionProjection;
  readonly capabilityDecisions: readonly RoutingCapabilityDecision[];
  readonly degradedCapabilityIds: readonly RoutingCapabilityId[];
  readonly deniedOptionalCapabilityIds: readonly RoutingCapabilityId[];
}

export interface ContextRequiredInitialExecutionEnvelopeResolution extends InitialExecutionEnvelopeResolutionBase {
  readonly outcome: 'require_context';
  readonly selectedMode?: HarnessExecutionMode;
  readonly fallbackMode?: 'communication';
  readonly capabilityDecisions: readonly [];
}

export interface ApprovalRequiredInitialExecutionEnvelopeResolution extends InitialExecutionEnvelopeResolutionBase {
  readonly outcome: 'require_approval';
  readonly selectedMode: HarnessExecutionMode;
  readonly capabilityDecisions: readonly [];
}

export interface BlockedInitialExecutionEnvelopeResolution extends InitialExecutionEnvelopeResolutionBase {
  readonly outcome: 'blocked';
  readonly selectedMode: HarnessExecutionMode;
  readonly budget: RuntimeModeBudgetSnapshot;
  readonly budgetDecision: InitialExecutionBudgetDecisionProjection;
  readonly capabilityDecisions: readonly RoutingCapabilityDecision[];
  readonly blockedCapabilityIds: readonly RoutingCapabilityId[];
  readonly viabilityFailures: readonly InitialExecutionModeViabilityFailure[];
}

export type InitialExecutionModeViabilityFailure =
  | 'context_budget_unavailable'
  | 'cost_budget_unavailable'
  | 'parallelism_budget_unavailable'
  | 'loop_budget_unavailable'
  | 'worker_budget_unavailable'
  | 'capability_not_supported_by_mode';

export type InitialExecutionEnvelopeResolution =
  | EffectiveInitialExecutionEnvelopeResolution
  | DegradedInitialExecutionEnvelopeResolution
  | ContextRequiredInitialExecutionEnvelopeResolution
  | ApprovalRequiredInitialExecutionEnvelopeResolution
  | BlockedInitialExecutionEnvelopeResolution;

export type EffectiveExecutionEnvelopePolicyErrorReason =
  | 'material_invalid'
  | 'assessment_invalid'
  | 'capability_decision_invalid'
  | 'budget_availability_invalid';

export class EffectiveExecutionEnvelopePolicyError extends Error {
  readonly name = 'EffectiveExecutionEnvelopePolicyError';
  readonly wouldBlock = true;
  readonly authorityEffect = 'none';
  readonly runtimeEffect = 'none';
  readonly zeroGrant = true;
  readonly hardSafety = 'preserved';
  readonly finalEdgeEnforcement = 'required';

  constructor(readonly reason: EffectiveExecutionEnvelopePolicyErrorReason) {
    super(`effective execution envelope resolution blocked: ${reason}`);
  }
}

const BUDGET_KEYS = Object.freeze([
  'contextTokenBudget',
  'costBudget',
  'workerBudget',
  'retryBudget',
  'loopBudget',
  'parallelismBudget',
] as const satisfies readonly (keyof RuntimeModeBudgetSnapshot)[]);

const PROVIDE_OBSERVABLE_REQUEST_SHAPE = 'action:provide_observable_request_shape';
const PROVIDE_CAPABILITY_OWNER_DECISION = 'action:provide_capability_owner_decision';
const PROVIDE_BUDGET_AVAILABILITY = 'action:provide_budget_availability';

type ValidatedInitialModeAssessment =
  | {
      readonly status: 'candidate_selected';
      readonly selectedInitialMode: HarnessExecutionMode;
      readonly requiredActionRefs: readonly [];
      readonly provenance: InitialExecutionAssessmentProvenance;
    }
  | {
      readonly status: 'require_context';
      readonly fallbackMode: 'communication';
      readonly requiredActionRefs: readonly string[];
      readonly provenance: InitialExecutionAssessmentProvenance;
    };

interface ValidatedCapabilityDecision {
  readonly status: 'resolved' | 'unresolved';
  readonly evaluations: readonly CapabilityOwnerHardSafetyEvaluation[];
  readonly capabilityDecisions: readonly RoutingCapabilityDecision[];
  readonly unresolvedOutcomes: readonly ('require_context' | 'require_approval')[];
  readonly requiredActionRefs: readonly string[];
  readonly provenance: InitialExecutionCapabilityDecisionProvenance;
}

interface ModeViability {
  readonly failures: readonly InitialExecutionModeViabilityFailure[];
  readonly incompatibleCapabilityIds: readonly RoutingCapabilityId[];
  readonly capabilityGates: readonly ModeCapabilityGate[];
}

interface ModeCapabilityGate {
  readonly capabilityId: RoutingCapabilityId;
  readonly decision: RuntimeCapabilityDecisionSnapshot;
}

export class EffectiveExecutionEnvelopePolicy {
  constructor(
    private readonly modeCatalog: RuntimeModePolicyCatalog = RuntimeModePolicyCatalog.standard(),
  ) {}

  resolve(input: EffectiveExecutionEnvelopePolicyInput): InitialExecutionEnvelopeResolution {
    try {
      const material = inputRecordFrom(input);
      const assessment = assessmentFrom(material.initialModeAssessment);

      if (assessment.status === 'require_context') {
        return deepFreeze({
          ...baseResolution(
            'require_context',
            assessment.requiredActionRefs,
            this.modeCatalog.version(),
            assessment.provenance,
          ),
          fallbackMode: assessment.fallbackMode,
          capabilityDecisions: [],
        });
      }

      if (material.capabilityOwnerDecision === undefined) {
        return deepFreeze({
          ...baseResolution(
            'require_context',
            [PROVIDE_CAPABILITY_OWNER_DECISION],
            this.modeCatalog.version(),
            assessment.provenance,
          ),
          selectedMode: assessment.selectedInitialMode,
          capabilityDecisions: [],
        });
      }

      const capabilityDecision = capabilityDecisionFrom(material.capabilityOwnerDecision);
      if (capabilityDecision.status === 'unresolved') {
        if (capabilityDecision.unresolvedOutcomes.includes('require_approval')) {
          return deepFreeze({
            ...baseResolution(
              'require_approval',
              capabilityDecision.requiredActionRefs,
              this.modeCatalog.version(),
              assessment.provenance,
              capabilityDecision.provenance,
            ),
            selectedMode: assessment.selectedInitialMode,
            capabilityDecisions: [],
          });
        }
        return deepFreeze({
          ...baseResolution(
            'require_context',
            capabilityDecision.requiredActionRefs,
            this.modeCatalog.version(),
            assessment.provenance,
            capabilityDecision.provenance,
          ),
          selectedMode: assessment.selectedInitialMode,
          capabilityDecisions: [],
        });
      }

      if (material.budgetAvailability === undefined) {
        return deepFreeze({
          ...baseResolution(
            'require_context',
            [PROVIDE_BUDGET_AVAILABILITY],
            this.modeCatalog.version(),
            assessment.provenance,
            capabilityDecision.provenance,
          ),
          selectedMode: assessment.selectedInitialMode,
          capabilityDecisions: [],
        });
      }

      const availability = budgetAvailabilityFrom(material.budgetAvailability);
      const budgetDecision = effectiveBudgetFor(
        assessment.selectedInitialMode,
        availability,
        this.modeCatalog,
      );
      const budget = budgetDecision.effective;
      const viability = modeViabilityFor(
        assessment.selectedInitialMode,
        budget,
        capabilityDecision.evaluations,
        this.modeCatalog,
      );
      const requiredDenied = capabilityDecision.evaluations.filter(
        evaluation =>
          evaluation.requestRequirement === 'required' && evaluation.outcome === 'block',
      );
      const incompatibleRequired = capabilityDecision.evaluations.filter(
        evaluation =>
          evaluation.requestRequirement === 'required' &&
          viability.incompatibleCapabilityIds.includes(evaluation.capabilityId),
      );
      const ownerCatalogEligibleCapabilityIds = capabilityDecision.evaluations
        .filter(
          evaluation => evaluation.outcome === 'allow' || evaluation.outcome === 'allow_degraded',
        )
        .map(evaluation => evaluation.capabilityId);
      const applicableCapabilityGates = viability.capabilityGates.filter(gate =>
        ownerCatalogEligibleCapabilityIds.includes(gate.capabilityId),
      );
      const approvalRequiredGates = applicableCapabilityGates.filter(modeGateRequiresApproval);
      const contextRequiredGates = applicableCapabilityGates.filter(
        gate => gate.decision.decision === 'require_context',
      );
      const blockedGates = applicableCapabilityGates.filter(
        gate => gate.decision.decision === 'block' && !modeGateRequiresApproval(gate),
      );
      const catalogDegradedCapabilityIds = orderedCapabilityIds(
        applicableCapabilityGates.flatMap(gate => gate.decision.degradedCapabilityIds),
      );
      const blockedCapabilityIds = orderedCapabilityIds([
        ...requiredDenied.map(evaluation => evaluation.capabilityId),
        ...incompatibleRequired.map(evaluation => evaluation.capabilityId),
        ...blockedGates.map(gate => gate.capabilityId),
      ]);

      if (viability.failures.length > 0 || blockedCapabilityIds.length > 0) {
        return deepFreeze({
          ...baseResolution(
            'blocked',
            [
              ...capabilityDecision.requiredActionRefs,
              ...requiredDenied.map(evaluation => requiredDeniedActionRef(evaluation.capabilityId)),
              ...incompatibleRequired.map(evaluation =>
                unsupportedCapabilityActionRef(
                  evaluation.capabilityId,
                  assessment.selectedInitialMode,
                ),
              ),
              ...viability.failures.map(failure =>
                viabilityActionRef(assessment.selectedInitialMode, failure),
              ),
              ...blockedGates.flatMap(catalogGateActionRefs),
            ],
            this.modeCatalog.version(),
            assessment.provenance,
            capabilityDecision.provenance,
          ),
          selectedMode: assessment.selectedInitialMode,
          budget,
          budgetDecision,
          capabilityDecisions: decisionsWithModeCapabilityGates(
            capabilityDecision.capabilityDecisions,
            viability.incompatibleCapabilityIds,
            catalogDegradedCapabilityIds,
          ),
          blockedCapabilityIds,
          viabilityFailures: viability.failures,
        });
      }

      if (approvalRequiredGates.length > 0) {
        return deepFreeze({
          ...baseResolution(
            'require_approval',
            [
              ...capabilityDecision.requiredActionRefs,
              ...approvalRequiredGates.flatMap(catalogGateActionRefs),
            ],
            this.modeCatalog.version(),
            assessment.provenance,
            capabilityDecision.provenance,
          ),
          selectedMode: assessment.selectedInitialMode,
          capabilityDecisions: [],
        });
      }

      if (contextRequiredGates.length > 0) {
        return deepFreeze({
          ...baseResolution(
            'require_context',
            [
              ...capabilityDecision.requiredActionRefs,
              ...contextRequiredGates.flatMap(catalogGateActionRefs),
            ],
            this.modeCatalog.version(),
            assessment.provenance,
            capabilityDecision.provenance,
          ),
          selectedMode: assessment.selectedInitialMode,
          capabilityDecisions: [],
        });
      }

      const deniedOptional = capabilityDecision.evaluations.filter(
        evaluation =>
          evaluation.requestRequirement === 'optional' && evaluation.outcome === 'block',
      );
      const degraded = capabilityDecision.evaluations.filter(
        evaluation => evaluation.outcome === 'allow_degraded',
      );
      const incompatibleOptional = capabilityDecision.evaluations.filter(
        evaluation =>
          evaluation.requestRequirement === 'optional' &&
          viability.incompatibleCapabilityIds.includes(evaluation.capabilityId),
      );
      if (
        deniedOptional.length > 0 ||
        degraded.length > 0 ||
        incompatibleOptional.length > 0 ||
        catalogDegradedCapabilityIds.length > 0
      ) {
        return deepFreeze({
          ...baseResolution(
            'degraded',
            [
              ...capabilityDecision.requiredActionRefs,
              ...deniedOptional.map(evaluation => optionalDeniedActionRef(evaluation.capabilityId)),
              ...incompatibleOptional.map(evaluation =>
                unsupportedCapabilityActionRef(
                  evaluation.capabilityId,
                  assessment.selectedInitialMode,
                ),
              ),
              ...applicableCapabilityGates.flatMap(catalogGateActionRefs),
            ],
            this.modeCatalog.version(),
            assessment.provenance,
            capabilityDecision.provenance,
          ),
          selectedMode: assessment.selectedInitialMode,
          budget,
          budgetDecision,
          capabilityDecisions: decisionsWithModeCapabilityGates(
            capabilityDecision.capabilityDecisions,
            viability.incompatibleCapabilityIds,
            catalogDegradedCapabilityIds,
          ),
          degradedCapabilityIds: orderedCapabilityIds([
            ...degraded.map(evaluation => evaluation.capabilityId),
            ...catalogDegradedCapabilityIds,
          ]),
          deniedOptionalCapabilityIds: orderedCapabilityIds(
            [...deniedOptional, ...incompatibleOptional].map(evaluation => evaluation.capabilityId),
          ),
        });
      }

      return deepFreeze({
        ...baseResolution(
          'effective',
          [],
          this.modeCatalog.version(),
          assessment.provenance,
          capabilityDecision.provenance,
        ),
        selectedMode: assessment.selectedInitialMode,
        budget,
        budgetDecision,
        capabilityDecisions: capabilityDecision.capabilityDecisions,
      });
    } catch (error) {
      throw normalizedPolicyError(error);
    }
  }
}

function inputRecordFrom(input: unknown): {
  readonly initialModeAssessment: unknown;
  readonly capabilityOwnerDecision?: unknown;
  readonly budgetAvailability?: unknown;
} {
  if (
    !isPlainRecord(input) ||
    !hasOnlyKeys(input, ['initialModeAssessment', 'capabilityOwnerDecision', 'budgetAvailability'])
  ) {
    throw new EffectiveExecutionEnvelopePolicyError('material_invalid');
  }
  if (!Reflect.getOwnPropertyDescriptor(input, 'initialModeAssessment')) {
    throw new EffectiveExecutionEnvelopePolicyError('material_invalid');
  }
  return {
    initialModeAssessment: ownValue(input, 'initialModeAssessment'),
    ...(Reflect.getOwnPropertyDescriptor(input, 'capabilityOwnerDecision')
      ? { capabilityOwnerDecision: ownValue(input, 'capabilityOwnerDecision') }
      : {}),
    ...(Reflect.getOwnPropertyDescriptor(input, 'budgetAvailability')
      ? { budgetAvailability: ownValue(input, 'budgetAvailability') }
      : {}),
  };
}

function assessmentFrom(value: unknown): ValidatedInitialModeAssessment {
  let assessment: RuntimeInitialModeAssessmentSnapshot;
  try {
    assessment = validateRuntimeInitialModeAssessmentSnapshot(value);
  } catch {
    throw new EffectiveExecutionEnvelopePolicyError('assessment_invalid');
  }
  const candidate =
    assessment.candidateMode === undefined
      ? {}
      : {
          candidateMode: assessment.candidateMode,
          candidateProducer: assessment.candidateProducer,
          candidateConfidence: assessment.candidateConfidence,
        };
  const provenance: InitialExecutionAssessmentProvenance = {
    reason: assessment.reason,
    candidateDisposition: assessment.candidateDisposition,
    ...candidate,
    selectionEvidenceRefs: assessment.selectionEvidenceRefs,
    candidateEvidenceRefs: assessment.candidateEvidenceRefs,
    advisoryEvidenceRefs: assessment.advisoryEvidenceRefs,
    excludedEvidenceRefs: assessment.excludedEvidenceRefs,
    policyVersion: assessment.policyVersion,
    selectionSource: assessment.selectionSource,
  };
  if (assessment.status === 'require_context') {
    return {
      status: assessment.status,
      fallbackMode: assessment.fallbackMode,
      requiredActionRefs: [PROVIDE_OBSERVABLE_REQUEST_SHAPE],
      provenance,
    };
  }
  return {
    status: assessment.status,
    selectedInitialMode: assessment.selectedInitialMode,
    requiredActionRefs: [],
    provenance,
  };
}

function capabilityDecisionFrom(value: unknown): ValidatedCapabilityDecision {
  let decision: CapabilityOwnerHardSafetyDecision;
  try {
    decision = validateCapabilityOwnerHardSafetyDecisionSnapshot(value);
  } catch {
    throw new EffectiveExecutionEnvelopePolicyError('capability_decision_invalid');
  }
  const provenance = {
    sliceRef: decision.sliceRef,
    boundedOutcomeRef: decision.boundedOutcomeRef,
    evaluationEvidenceRefs: decision.evaluationEvidenceRefs,
  };
  if (decision.status === 'unresolved') {
    return {
      status: decision.status,
      evaluations: decision.evaluations,
      capabilityDecisions: [],
      unresolvedOutcomes: decision.unresolvedOutcomes,
      requiredActionRefs: decision.requiredActionRefs,
      provenance,
    };
  }
  return {
    status: decision.status,
    evaluations: decision.evaluations,
    capabilityDecisions: decision.routingCapabilityDecisions,
    unresolvedOutcomes: [],
    requiredActionRefs: orderedRefs(
      decision.evaluations.flatMap(evaluation => evaluation.requiredActionRefs),
    ),
    provenance,
  };
}

function budgetAvailabilityFrom(value: unknown): RuntimeModeBudgetSnapshot {
  if (!isPlainRecord(value) || !hasExactKeys(value, BUDGET_KEYS)) {
    throw new EffectiveExecutionEnvelopePolicyError('budget_availability_invalid');
  }
  const result = {} as Record<keyof RuntimeModeBudgetSnapshot, number>;
  for (const key of BUDGET_KEYS) {
    const component = ownValue(value, key);
    if (!Number.isSafeInteger(component) || (component as number) < 0) {
      throw new EffectiveExecutionEnvelopePolicyError('budget_availability_invalid');
    }
    result[key] = component as number;
  }
  return result;
}

function effectiveBudgetFor(
  mode: HarnessExecutionMode,
  availability: RuntimeModeBudgetSnapshot,
  catalog: RuntimeModePolicyCatalog,
): InitialExecutionBudgetDecisionProjection {
  const maximum = catalog.derive({ mode }).execution.budget;
  const effective = Object.fromEntries(
    BUDGET_KEYS.map(key => [key, Math.min(maximum[key], availability[key])]),
  ) as unknown as RuntimeModeBudgetSnapshot;
  return {
    catalogMaximum: budgetSnapshotFrom(maximum),
    suppliedAvailability: budgetSnapshotFrom(availability),
    effective: budgetSnapshotFrom(effective),
    narrowedDimensions: BUDGET_KEYS.filter(key => effective[key] < maximum[key]),
  };
}

function modeViabilityFor(
  mode: HarnessExecutionMode,
  budget: RuntimeModeBudgetSnapshot,
  evaluations: readonly CapabilityOwnerHardSafetyEvaluation[],
  catalog: RuntimeModePolicyCatalog,
): ModeViability {
  const failures: InitialExecutionModeViabilityFailure[] = [];
  if (budget.contextTokenBudget === 0) failures.push('context_budget_unavailable');
  if (budget.costBudget === 0) failures.push('cost_budget_unavailable');
  if (budget.parallelismBudget === 0) failures.push('parallelism_budget_unavailable');
  if ((mode === 'loop' || mode === 'orchestration') && budget.loopBudget === 0) {
    failures.push('loop_budget_unavailable');
  }
  if (mode === 'orchestration' && budget.workerBudget === 0) {
    failures.push('worker_budget_unavailable');
  }
  const capabilityGateResults = evaluations.map(evaluation => ({
    evaluation,
    gate: modeCapabilityGateFor(mode, evaluation, budget, catalog),
  }));
  const incompatibleCapabilityIds = capabilityGateResults
    .filter(result => result.gate === undefined)
    .map(result => result.evaluation.capabilityId);
  if (
    evaluations.some(
      evaluation =>
        evaluation.requestRequirement === 'required' &&
        incompatibleCapabilityIds.includes(evaluation.capabilityId),
    )
  ) {
    failures.push('capability_not_supported_by_mode');
  }
  return {
    failures,
    incompatibleCapabilityIds: orderedCapabilityIds(incompatibleCapabilityIds),
    capabilityGates: capabilityGateResults.flatMap(result =>
      result.gate === undefined ? [] : [result.gate],
    ),
  };
}

function modeCapabilityGateFor(
  mode: HarnessExecutionMode,
  evaluation: CapabilityOwnerHardSafetyEvaluation,
  budget: RuntimeModeBudgetSnapshot,
  catalog: RuntimeModePolicyCatalog,
): ModeCapabilityGate | undefined {
  const request: RoutingCapabilityRequest = {
    capabilityId: evaluation.capabilityId,
    requirement: evaluation.requestRequirement,
    evidenceRefs: evaluation.evidenceRefs,
  };
  try {
    const envelope = catalog.derive({
      mode,
      capabilityRequests: [request],
      workspace:
        request.capabilityId === 'workspace_read' || request.capabilityId === 'workspace_write'
          ? { status: 'unavailable' }
          : { status: 'not_requested' },
      budgetNarrowing: budget,
    });
    return {
      capabilityId: evaluation.capabilityId,
      decision: envelope.capabilityDecision,
    };
  } catch (error) {
    if (
      error instanceof RuntimeModeContractError &&
      error.reason === 'capability_not_supported_by_mode'
    ) {
      return undefined;
    }
    throw error;
  }
}

function baseResolution<T extends InitialExecutionEnvelopeOutcome>(
  outcome: T,
  requiredActionRefs: readonly string[],
  policyVersion: RuntimeModePolicyVersion,
  assessmentProvenance: InitialExecutionAssessmentProvenance,
  capabilityDecisionProvenance?: InitialExecutionCapabilityDecisionProvenance,
): InitialExecutionEnvelopeResolutionBase & { readonly outcome: T } {
  return {
    outcome,
    requiredActionRefs: orderedRefs(requiredActionRefs),
    assessmentProvenance,
    ...(capabilityDecisionProvenance ? { capabilityDecisionProvenance } : {}),
    policyVersion,
    authoritySource: 'capability_owner_policy',
    authorityEffect: 'none',
    runtimeEffect: 'none',
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  };
}

function decisionsWithModeCapabilityGates(
  decisions: readonly RoutingCapabilityDecision[],
  unsupportedCapabilityIds: readonly RoutingCapabilityId[],
  degradedCapabilityIds: readonly RoutingCapabilityId[],
): readonly RoutingCapabilityDecision[] {
  return decisions.map(decision => {
    if (unsupportedCapabilityIds.includes(decision.capabilityId)) {
      return { ...decision, decision: 'denied' };
    }
    if (degradedCapabilityIds.includes(decision.capabilityId)) {
      return { ...decision, decision: 'degraded' };
    }
    return decision;
  });
}

function modeGateRequiresApproval(gate: ModeCapabilityGate): boolean {
  return (
    gate.decision.decision === 'require_approval' ||
    gate.decision.requiredActions.includes('owner_approval_required')
  );
}

function catalogGateActionRefs(gate: ModeCapabilityGate): readonly string[] {
  return [
    ...gate.decision.requiredActions.map(action => `action:${action}`),
    ...(gate.decision.stopCondition ? [`checkpoint:${gate.decision.stopCondition}`] : []),
  ];
}

function requiredDeniedActionRef(capabilityId: RoutingCapabilityId): string {
  return `capability:${capabilityId}:required_denied`;
}

function optionalDeniedActionRef(capabilityId: RoutingCapabilityId): string {
  return `capability:${capabilityId}:optional_denied`;
}

function unsupportedCapabilityActionRef(
  capabilityId: RoutingCapabilityId,
  mode: HarnessExecutionMode,
): string {
  return `capability:${capabilityId}:unsupported_by_mode:${mode}`;
}

function viabilityActionRef(
  mode: HarnessExecutionMode,
  failure: InitialExecutionModeViabilityFailure,
): string {
  return `budget:${mode}:${failure}`;
}

function orderedRefs(refs: readonly string[]): readonly string[] {
  return [...new Set(refs)].sort(compareStrings);
}

function budgetSnapshotFrom(value: RuntimeModeBudgetSnapshot): RuntimeModeBudgetSnapshot {
  return Object.fromEntries(
    BUDGET_KEYS.map(key => [key, value[key]]),
  ) as unknown as RuntimeModeBudgetSnapshot;
}

function orderedCapabilityIds(ids: readonly RoutingCapabilityId[]): readonly RoutingCapabilityId[] {
  return [...new Set(ids)].sort(
    (left, right) => ROUTING_CAPABILITY_IDS.indexOf(left) - ROUTING_CAPABILITY_IDS.indexOf(right),
  );
}

function isPlainRecord(value: unknown): value is Record<PropertyKey, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    Reflect.getPrototypeOf(value) === Object.prototype &&
    Reflect.ownKeys(value).every(key => {
      if (typeof key !== 'string') return false;
      const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
      return Boolean(descriptor && 'value' in descriptor);
    })
  );
}

function ownValue(record: object, key: PropertyKey): unknown {
  const descriptor = Reflect.getOwnPropertyDescriptor(record, key);
  return descriptor && 'value' in descriptor ? descriptor.value : undefined;
}

function hasOnlyKeys(record: object, allowed: readonly string[]): boolean {
  return Reflect.ownKeys(record).every(key => typeof key === 'string' && allowed.includes(key));
}

function hasExactKeys(record: object, expected: readonly string[]): boolean {
  const keys = Reflect.ownKeys(record);
  return keys.length === expected.length && expected.every(key => keys.includes(key));
}

function compareStrings(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function normalizedPolicyError(error: unknown): EffectiveExecutionEnvelopePolicyError {
  return error instanceof EffectiveExecutionEnvelopePolicyError
    ? error
    : new EffectiveExecutionEnvelopePolicyError('material_invalid');
}

function deepFreeze<T>(value: T): T {
  if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return value;
  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
    if (descriptor && 'value' in descriptor) deepFreeze(descriptor.value);
  }
  return Object.freeze(value);
}
