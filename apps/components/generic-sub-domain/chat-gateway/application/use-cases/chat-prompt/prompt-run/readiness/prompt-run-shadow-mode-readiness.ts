import type { DecideConversationPurpose } from '../../../../ports/inbound/chat-conversation-use-case-ports.js';
import type { DeriveRuntimeExecutionProfile } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  PromptRunShadowCapabilityRequest,
  PromptRunShadowWorkstream,
} from '../../../../../domain/prompt-run/index.js';
import type { PromptRunShadowCapabilityReader } from '../../../../ports/outbound/run/prompt-run-shadow-capability-reader.js';
import type {
  PromptRunShadowConfidenceBand,
  PromptRunShadowComparisonAxisObservation,
  PromptRunShadowModeObservation,
  PromptRunShadowModeObservationRecorder,
  PromptRunShadowWorkspaceStatus,
} from '../../../../ports/outbound/run/prompt-run-shadow-mode-observation-recorder.js';
import type { PromptRunShadowWorkstreamReader } from '../../../../ports/outbound/run/prompt-run-shadow-workstream-reader.js';
import type { PromptRunShadowPostureReader } from '../../../../ports/outbound/run/prompt-run-shadow-posture-reader.js';
import type { PromptRunTrustedShadowModeReader } from '../../../../ports/outbound/run/prompt-run-trusted-shadow-mode-reader.js';
import type {
  PromptRunShadowModeBindingSeed,
  PromptRunShadowModeContinuationCorrelation,
  PromptRunShadowModeFreshDerivationIssuer,
  PromptRunShadowModeFreshDerivationReceipt,
  PromptRunShadowModePreparedSuccessorClaimant,
  PromptRunShadowModePreparedSuccessorGeneration,
  PromptRunShadowModePreparedSuccessorReceipt,
  PromptRunShadowModeTransitionReason,
} from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import {
  PromptRunShadowModeSelector,
  PromptRunShadowWorkspaceProjection,
} from '../../../../../domain/prompt-run/index.js';
import {
  PROMPT_RUN_AGENT_RUNTIME_MODEL_DECISION_EVIDENCE_UNAVAILABLE,
  PromptRunShadowMismatchClassifier,
  type PromptRunAgentRuntimeModelDecisionEvidence,
} from '../../../../../domain/prompt-run/shadow-mode/prompt-run-shadow-mismatch-classifier.js';

const PROMPT_RUN_SHADOW_COMPARISON_AXIS_ORDER = Object.freeze([
  'route',
  'topology',
  'tier',
  'workstream_role',
  'workspace',
  'rejected_selection',
] as const);

const PROMPT_RUN_SHADOW_COMPARISON_UNAVAILABLE = Object.freeze(
  PROMPT_RUN_SHADOW_COMPARISON_AXIS_ORDER.map(axis =>
    Object.freeze({
      axis,
      status: 'unknown' as const,
      mismatches: Object.freeze([]),
    }),
  ),
);

export interface PromptRunShadowModeReadinessInput {
  readonly requestRefId: string;
  readonly taskRefId?: string;
  readonly content: string;
  readonly candidateWorkspacePath?: string;
  readonly legacy: {
    readonly routeKind: string;
    readonly topology: string;
    readonly modelTier?: string;
    readonly selectedAgentRoles: readonly string[];
    readonly workspaceLookupPerformed: boolean;
  };
}

export interface PromptRunShadowModeReadinessDependencies {
  readonly decideConversationPurpose: DecideConversationPurpose;
  readonly deriveRuntimeExecutionProfile: DeriveRuntimeExecutionProfile;
  readonly trustedModeReader: PromptRunTrustedShadowModeReader;
  readonly workstreamReader: PromptRunShadowWorkstreamReader;
  readonly capabilityReader: PromptRunShadowCapabilityReader;
  readonly recorder: PromptRunShadowModeObservationRecorder;
  readonly postureReader: PromptRunShadowPostureReader;
  readonly modelDecisionEvidenceReader: PromptRunAgentRuntimeModelDecisionEvidenceReader;
}

/**
 * Private Gateway seam for the assignment-correlated Agent Runtime projection.
 * It deliberately exposes no provider, model, endpoint, service, or price fact.
 */
export interface PromptRunAgentRuntimeModelDecisionEvidenceReader {
  read(input: {
    readonly requestRefId: string;
    readonly taskRefId?: string;
  }): PromptRunAgentRuntimeModelDecisionEvidence;
}

interface PromptRunShadowModeDerivationDependencies {
  readonly decideConversationPurpose: DecideConversationPurpose;
  readonly deriveRuntimeExecutionProfile: DeriveRuntimeExecutionProfile;
  readonly trustedModeReader: PromptRunTrustedShadowModeReader;
  readonly workstreamReader: PromptRunShadowWorkstreamReader;
  readonly capabilityReader: PromptRunShadowCapabilityReader;
  readonly postureReader: PromptRunShadowPostureReader;
}

interface PromptRunShadowModeDerivationInput {
  readonly requestRefId: string;
  readonly taskRefId?: string;
  readonly content: string;
  readonly candidateWorkspacePath?: string;
}

export interface PromptRunShadowModeContinuationReadinessDependencies extends PromptRunShadowModeDerivationDependencies {
  readonly preparedSuccessorClaimant: PromptRunShadowModePreparedSuccessorClaimant;
  readonly freshDerivationIssuer: PromptRunShadowModeFreshDerivationIssuer;
}

export interface PromptRunShadowModeFreshContinuationDerivation {
  readonly receipt: PromptRunShadowModeFreshDerivationReceipt;
  readonly generation: PromptRunShadowModePreparedSuccessorGeneration;
}

export class PromptRunShadowModeReadiness {
  private readonly selector = new PromptRunShadowModeSelector();
  private readonly workspace = new PromptRunShadowWorkspaceProjection();
  private readonly mismatches = new PromptRunShadowMismatchClassifier();

  constructor(private readonly dependencies: PromptRunShadowModeReadinessDependencies) {}

  observe(input: PromptRunShadowModeReadinessInput): void {
    try {
      const derivation = deriveShadowMode(this.dependencies, input, this.selector, this.workspace);
      const {
        privateCorrelation,
        purpose,
        selection,
        workstreamEvidence,
        capabilityRequests,
        workspace,
        enforcementPosture,
        shadow,
        policyVersion,
        ownerSafety,
      } = derivation;
      const comparison = this.mismatches.compare({
        selectionRejected: selection.trustedRejected,
        modelDecisionEvidence: safeModelDecisionEvidence(this.dependencies, input),
        shadow: {
          workflow: shadow.execution.workflow,
          workstreams: shadow.workstreams,
          workspaceStatus: shadowWorkspaceStatus(shadow.workspace.status),
        },
        legacy: {
          ...input.legacy,
        },
      });
      this.safeRecord(
        {
          schemaVersion: 1,
          policyVersion,
          ...privateCorrelation,
          purpose: purpose.purpose,
          confidenceBand: confidenceBand(purpose.confidence),
          selectedMode: shadow.execution.mode,
          selectionSource: selection.source,
          workstreams: [...shadow.workstreams],
          capabilityIds: shadow.execution.capabilityRequests.map(request => request.capabilityId),
          trustedEvidenceCount:
            selection.trustedEvidenceCount +
            workstreamEvidence.reduce((count, item) => count + item.evidenceRefs.length, 0) +
            capabilityRequests.reduce((count, item) => count + item.evidenceRefs.length, 0),
          workspaceStatus: shadowWorkspaceStatus(shadow.workspace.status),
          authorityLookupExpected: workspace.authorityLookupExpected,
          enforcementPosture,
          comparisonAxes: comparison.axes,
          mismatches: recordedComparisonMismatches(comparison),
          zeroGrant: ownerSafety.zeroGrant,
          hardSafety: ownerSafety.hardSafety,
          finalEdgeEnforcement: ownerSafety.finalEdgeEnforcement,
          rollbackOwner: 'chat-gateway-compatibility',
          rollbackDisposition: 'disable-shadow-observer',
        },
        input.candidateWorkspacePath,
      );
    } catch {
      this.recordUnavailable(input);
    }
  }

  private recordUnavailable(input: PromptRunShadowModeReadinessInput): void {
    this.safeRecord(
      {
        schemaVersion: 1,
        policyVersion: 'unavailable',
        requestRefId: input.requestRefId,
        purpose: 'unavailable',
        confidenceBand: 'unavailable',
        selectedMode: 'communication',
        selectionSource: 'communication_fallback',
        workstreams: [],
        capabilityIds: [],
        trustedEvidenceCount: 0,
        workspaceStatus: 'not_requested',
        authorityLookupExpected: false,
        enforcementPosture: 'enforced',
        comparisonAxes: PROMPT_RUN_SHADOW_COMPARISON_UNAVAILABLE,
        mismatches: ['shadow_profile_derivation_unavailable'],
        zeroGrant: 'unavailable',
        hardSafety: 'unavailable',
        finalEdgeEnforcement: 'unavailable',
        rollbackOwner: 'chat-gateway-compatibility',
        rollbackDisposition: 'disable-shadow-observer',
      },
      input.candidateWorkspacePath,
    );
  }

  private safeRecord(observation: PromptRunShadowModeObservation, workspacePath?: string): void {
    try {
      this.dependencies.recorder.record(
        observation,
        workspacePath === undefined ? undefined : { workspacePath },
      );
    } catch {
      // Shadow evidence must never change the effective legacy prompt path.
    }
  }
}

function recordedComparisonMismatches(comparison: {
  readonly axes: readonly PromptRunShadowComparisonAxisObservation[];
  readonly mismatches: PromptRunShadowModeObservation['mismatches'];
}): PromptRunShadowModeObservation['mismatches'] {
  if (
    comparison.mismatches.length === 1 &&
    comparison.mismatches[0] === 'aligned' &&
    comparison.axes.some(axis => axis.status === 'unknown')
  ) {
    return Object.freeze([]);
  }
  return comparison.mismatches;
}

function safeModelDecisionEvidence(
  dependencies: PromptRunShadowModeReadinessDependencies,
  input: PromptRunShadowModeReadinessInput,
): PromptRunAgentRuntimeModelDecisionEvidence {
  try {
    return dependencies.modelDecisionEvidenceReader.read({
      requestRefId: input.requestRefId,
      ...(input.taskRefId === undefined ? {} : { taskRefId: input.taskRefId }),
    });
  } catch {
    return PROMPT_RUN_AGENT_RUNTIME_MODEL_DECISION_EVIDENCE_UNAVAILABLE;
  }
}

/** Dormant B0 producer. B2 may call it only after prepareContinuation returns ready. */
export class PromptRunShadowModeContinuationReadiness {
  private readonly selector = new PromptRunShadowModeSelector();
  private readonly workspace = new PromptRunShadowWorkspaceProjection();

  constructor(
    private readonly dependencies: PromptRunShadowModeContinuationReadinessDependencies,
  ) {}

  deriveForContinuation(
    prepared: PromptRunShadowModePreparedSuccessorReceipt,
    expectedCorrelation: PromptRunShadowModeContinuationCorrelation,
  ): PromptRunShadowModeFreshContinuationDerivation | undefined {
    try {
      exactContinuationCorrelation(expectedCorrelation);
      return this.dependencies.preparedSuccessorClaimant.claim(prepared, material => {
        exactContinuationCorrelation(material.correlation);
        if (!sameContinuationCorrelation(material.correlation, expectedCorrelation)) {
          throw new Error('shadow continuation correlation mismatch');
        }
        const derivation = deriveShadowMode(
          this.dependencies,
          {
            requestRefId: material.request.requestRefId,
            ...(material.request.taskRefId === undefined
              ? {}
              : { taskRefId: material.request.taskRefId }),
            content: material.request.content,
            ...(material.request.candidateWorkspacePath === undefined
              ? {}
              : { candidateWorkspacePath: material.request.candidateWorkspacePath }),
          },
          this.selector,
          this.workspace,
        );
        const { selection, workspace, shadow, policyVersion, ownerSafety, evidenceRefs } =
          derivation;
        if (selection.mode === 'orchestration') return undefined;
        const successorSeed = bindingSeed({
          mode: shadow.execution.mode,
          policyVersion,
          workstreams: shadow.workstreams,
          capabilityRequests: shadow.execution.capabilityRequests,
          capabilityDecision: shadow.capabilityDecision,
          workspaceStatus: shadowWorkspaceStatus(shadow.workspace.status),
          budget: shadow.execution.budget,
          evidenceRefs,
          ...ownerSafety,
        });
        const receipt = this.dependencies.freshDerivationIssuer.issue({
          generation: material.generation,
          successorSeed,
          workspace: workspace.state,
          reason: transitionReason(selection.source, derivation.purpose.purpose),
          correlation: material.correlation,
          evidenceRefs: successorSeed.evidenceRefs,
        });
        return Object.freeze({ receipt, generation: material.generation });
      });
    } catch {
      return undefined;
    }
  }
}

function sameContinuationCorrelation(
  actual: PromptRunShadowModeContinuationCorrelation,
  expected: PromptRunShadowModeContinuationCorrelation,
): boolean {
  return (
    Object.prototype.hasOwnProperty.call(actual, 'successorTaskRefId') ===
      Object.prototype.hasOwnProperty.call(expected, 'successorTaskRefId') &&
    actual.originalRequestRefId === expected.originalRequestRefId &&
    actual.successorRequestRefId === expected.successorRequestRefId &&
    actual.successorTaskRefId === expected.successorTaskRefId &&
    actual.claimedPrincipal.connectionId === expected.claimedPrincipal.connectionId &&
    actual.claimedPrincipal.claimedTeamId === expected.claimedPrincipal.claimedTeamId &&
    actual.claimedPrincipal.claimedUserId === expected.claimedPrincipal.claimedUserId &&
    actual.coordinationId === expected.coordinationId &&
    actual.originalOrchestratorRunId === expected.originalOrchestratorRunId &&
    actual.subAgentRunId === expected.subAgentRunId
  );
}

function exactContinuationCorrelation(value: PromptRunShadowModeContinuationCorrelation): void {
  exactPrivateObject(
    value,
    [
      'originalRequestRefId',
      'successorRequestRefId',
      'claimedPrincipal',
      'coordinationId',
      'originalOrchestratorRunId',
      'subAgentRunId',
    ],
    ['successorTaskRefId'],
  );
  exactPrivateObject(value.claimedPrincipal, ['connectionId', 'claimedTeamId', 'claimedUserId']);
  stablePrivateRef(value.originalRequestRefId);
  stablePrivateRef(value.successorRequestRefId);
  if (value.successorTaskRefId !== undefined) stablePrivateRef(value.successorTaskRefId);
  stablePrivateRef(value.claimedPrincipal.connectionId);
  stablePrivateRef(value.claimedPrincipal.claimedTeamId);
  stablePrivateRef(value.claimedPrincipal.claimedUserId);
  stablePrivateRef(value.coordinationId);
  stablePrivateRef(value.originalOrchestratorRunId);
  stablePrivateRef(value.subAgentRunId);
}

function exactPrivateObject(
  value: unknown,
  required: readonly string[],
  optional: readonly string[] = [],
): void {
  if (
    value === null ||
    typeof value !== 'object' ||
    Object.getPrototypeOf(value) !== Object.prototype
  ) {
    throw new Error('shadow continuation correlation invalid');
  }
  const allowed = [...required, ...optional];
  const keys = Reflect.ownKeys(value);
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (
    required.some(key => !keys.includes(key)) ||
    keys.some(key => {
      if (typeof key !== 'string' || !allowed.includes(key)) return true;
      const descriptor = descriptors[key];
      return descriptor === undefined || !('value' in descriptor) || descriptor.enumerable !== true;
    })
  ) {
    throw new Error('shadow continuation correlation invalid');
  }
}

function stablePrivateRef(value: unknown): void {
  if (typeof value !== 'string' || !/^[a-z0-9][a-z0-9:._-]{0,159}$/i.test(value)) {
    throw new Error('shadow continuation correlation invalid');
  }
}

function deriveShadowMode(
  dependencies: PromptRunShadowModeDerivationDependencies,
  input: PromptRunShadowModeDerivationInput,
  selector: PromptRunShadowModeSelector,
  workspaceProjection: PromptRunShadowWorkspaceProjection,
) {
  const privateCorrelation = Object.freeze({ requestRefId: input.requestRefId });
  const purpose = dependencies.decideConversationPurpose.conduct({
    content: input.content,
    ...privateCorrelation,
    ...(input.taskRefId === undefined ? {} : { taskRefId: input.taskRefId }),
  });
  const trusted = dependencies.trustedModeReader.read(privateCorrelation);
  const selection = selector.select({ purpose, trusted });
  const workstreamEvidence = dependencies.workstreamReader.read(privateCorrelation);
  const workstreams = validatedWorkstreams(workstreamEvidence);
  const capabilityRequests = copiedCapabilityRequests(
    dependencies.capabilityReader.read(privateCorrelation),
  );
  const workspace = workspaceProjection.project({
    capabilityRequests,
    candidateWorkspacePath: input.candidateWorkspacePath,
  });
  const enforcementPosture = dependencies.postureReader.read({
    requestRefId: input.requestRefId,
    ...(input.candidateWorkspacePath === undefined
      ? {}
      : { candidateWorkspacePath: input.candidateWorkspacePath }),
  });
  const shadow = dependencies.deriveRuntimeExecutionProfile.conduct({
    mode: selection.mode,
    workstreams,
    capabilityRequests,
    workspace: workspace.state,
    enforcementPosture,
  });
  const policyVersion = validatedPolicyVersion(shadow.execution.policyVersion);
  const ownerSafety = validatedOwnerSafety(shadow);
  const evidenceRefs = [
    ...purpose.evidence,
    ...workstreamEvidence.flatMap(item => item.evidenceRefs),
    ...capabilityRequests.flatMap(item => item.evidenceRefs),
    ...(trusted !== undefined && !selection.trustedRejected ? trusted.evidenceRefs : []),
  ];
  return Object.freeze({
    privateCorrelation,
    purpose,
    trusted,
    selection,
    workstreamEvidence,
    workstreams,
    capabilityRequests,
    workspace,
    enforcementPosture,
    shadow,
    policyVersion,
    ownerSafety,
    evidenceRefs,
  });
}

function transitionReason(
  source:
    | 'trusted_request'
    | 'trusted_session_default'
    | 'conversation_purpose'
    | 'communication_fallback',
  purpose: 'communication' | 'task' | 'loop' | 'workflow_control',
): PromptRunShadowModeTransitionReason {
  if (source === 'trusted_request' || source === 'trusted_session_default') {
    return 'trusted_session_request';
  }
  if (source === 'communication_fallback') return 'degraded_fallback';
  if (purpose === 'loop') return 'loop_execution_required';
  return 'automatic_unprivileged';
}

function validatedPolicyVersion(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-z0-9][a-z0-9:._-]{0,159}$/i.test(value)) {
    throw new Error('Runtime owner policy version invalid');
  }
  return value;
}

function validatedOwnerSafety(shadow: {
  readonly execution: {
    readonly zeroGrant: unknown;
    readonly hardSafety: unknown;
    readonly finalEdgeEnforcement: unknown;
  };
  readonly capabilityDecision: { readonly zeroGrant: unknown };
  readonly zeroGrant: unknown;
  readonly hardSafety: unknown;
  readonly finalEdgeEnforcement: unknown;
}): {
  readonly zeroGrant: true;
  readonly hardSafety: 'preserved';
  readonly finalEdgeEnforcement: 'required';
} {
  if (
    shadow.zeroGrant !== true ||
    shadow.hardSafety !== 'preserved' ||
    shadow.finalEdgeEnforcement !== 'required' ||
    shadow.execution.zeroGrant !== true ||
    shadow.execution.hardSafety !== 'preserved' ||
    shadow.execution.finalEdgeEnforcement !== 'required' ||
    shadow.capabilityDecision.zeroGrant !== true
  ) {
    throw new Error('Runtime owner safety marker invalid');
  }
  return Object.freeze({
    zeroGrant: shadow.zeroGrant,
    hardSafety: shadow.hardSafety,
    finalEdgeEnforcement: shadow.finalEdgeEnforcement,
  });
}

function confidenceBand(confidence: number): PromptRunShadowConfidenceBand {
  if (!Number.isFinite(confidence)) return 'unavailable';
  if (confidence >= 0.8) return 'high';
  if (confidence >= 0.5) return 'medium';
  return 'low';
}

function validatedWorkstreams(
  input: readonly {
    readonly workstream: PromptRunShadowWorkstream;
    readonly evidenceRefs: readonly string[];
  }[],
): readonly PromptRunShadowWorkstream[] {
  if (input.some(item => !hasValueFreeRefs(item.evidenceRefs))) {
    throw new Error('shadow workstream evidence invalid');
  }
  return input.map(item => item.workstream);
}

function copiedCapabilityRequests(
  input: readonly PromptRunShadowCapabilityRequest[],
): readonly PromptRunShadowCapabilityRequest[] {
  return input.map(request => {
    if (!hasValueFreeRefs(request.evidenceRefs)) {
      throw new Error('shadow capability evidence invalid');
    }
    return {
      capabilityId: request.capabilityId,
      requirement: request.requirement,
      evidenceRefs: [...request.evidenceRefs],
    };
  });
}

function hasValueFreeRefs(refs: readonly string[]): boolean {
  return refs.length > 0 && refs.every(ref => /^[a-z0-9][a-z0-9:._-]{0,159}$/i.test(ref));
}

function shadowWorkspaceStatus(value: string): PromptRunShadowWorkspaceStatus {
  if (value === 'not_requested' || value === 'unavailable' || value === 'present_untrusted') {
    return value;
  }
  throw new Error('positive shadow workspace authority is forbidden');
}

function bindingSeed(input: {
  readonly mode: unknown;
  readonly policyVersion: string;
  readonly workstreams: readonly string[];
  readonly capabilityRequests: readonly {
    readonly capabilityId: string;
    readonly requirement: string;
    readonly evidenceRefs: readonly string[];
  }[];
  readonly capabilityDecision: {
    readonly decision: string;
    readonly allowedCapabilityIds: readonly string[];
    readonly degradedCapabilityIds: readonly string[];
    readonly deniedCapabilityIds: readonly string[];
    readonly requiredActions: readonly string[];
    readonly stopCondition?: string;
    readonly zeroGrant: unknown;
  };
  readonly workspaceStatus: PromptRunShadowWorkspaceStatus;
  readonly budget: PromptRunShadowModeBindingSeed['budget'];
  readonly evidenceRefs: readonly string[];
  readonly zeroGrant: true;
  readonly hardSafety: 'preserved';
  readonly finalEdgeEnforcement: 'required';
}): PromptRunShadowModeBindingSeed {
  exactPlainObject(input, [
    'mode',
    'policyVersion',
    'workstreams',
    'capabilityRequests',
    'capabilityDecision',
    'workspaceStatus',
    'budget',
    'evidenceRefs',
    'zeroGrant',
    'hardSafety',
    'finalEdgeEnforcement',
  ]);
  if (!MODES.includes(input.mode as (typeof MODES)[number])) throw new Error('mode invalid');
  exactPlainArray(input.workstreams);
  if (
    input.workstreams.some(value => !WORKSTREAMS.includes(value as never)) ||
    new Set(input.workstreams).size !== input.workstreams.length
  ) {
    throw new Error('workstreams invalid');
  }
  exactPlainArray(input.capabilityRequests);
  const capabilityRequests = input.capabilityRequests.map(request => {
    exactPlainObject(request, ['capabilityId', 'requirement', 'evidenceRefs']);
    if (
      !CAPABILITIES.includes(request.capabilityId as never) ||
      (request.requirement !== 'required' && request.requirement !== 'optional')
    ) {
      throw new Error('capability request invalid');
    }
    return {
      capabilityId:
        request.capabilityId as PromptRunShadowModeBindingSeed['capabilityRequests'][number]['capabilityId'],
      requirement:
        request.requirement as PromptRunShadowModeBindingSeed['capabilityRequests'][number]['requirement'],
      evidenceRefs: copiedValueFreeRefs(request.evidenceRefs, false),
    };
  });
  if (
    new Set(capabilityRequests.map(request => request.capabilityId)).size !==
    capabilityRequests.length
  ) {
    throw new Error('capability request duplicate');
  }
  const evidenceRefs = copiedValueFreeRefs([...new Set(input.evidenceRefs)], false);
  const decision = input.capabilityDecision;
  exactPlainObject(
    decision,
    [
      'decision',
      'allowedCapabilityIds',
      'degradedCapabilityIds',
      'deniedCapabilityIds',
      'requiredActions',
      'zeroGrant',
    ],
    ['stopCondition'],
  );
  exactPlainArray(decision.requiredActions);
  if (
    !DECISIONS.includes(decision.decision as (typeof DECISIONS)[number]) ||
    decision.zeroGrant !== true ||
    decision.requiredActions.some(action => !REQUIRED_ACTIONS.includes(action as never)) ||
    new Set(decision.requiredActions).size !== decision.requiredActions.length ||
    (decision.stopCondition !== undefined &&
      !STOP_CONDITIONS.includes(decision.stopCondition as never))
  ) {
    throw new Error('capability decision invalid');
  }
  for (const ids of [
    decision.allowedCapabilityIds,
    decision.degradedCapabilityIds,
    decision.deniedCapabilityIds,
  ]) {
    exactPlainArray(ids);
    if (ids.some(id => !CAPABILITIES.includes(id as never)) || new Set(ids).size !== ids.length) {
      throw new Error('capability decision invalid');
    }
  }
  const allDecisionCapabilityIds = [
    ...decision.allowedCapabilityIds,
    ...decision.degradedCapabilityIds,
    ...decision.deniedCapabilityIds,
  ];
  if (new Set(allDecisionCapabilityIds).size !== allDecisionCapabilityIds.length) {
    throw new Error('capability decision overlap invalid');
  }
  const requestedCapabilityIds = capabilityRequests.map(request => request.capabilityId);
  if (
    requestedCapabilityIds.length !== allDecisionCapabilityIds.length ||
    requestedCapabilityIds.some(capabilityId => !allDecisionCapabilityIds.includes(capabilityId))
  ) {
    throw new Error('capability decision partition invalid');
  }
  exactPlainObject(input.budget, BUDGET_KEYS);
  const budget = Object.fromEntries(
    BUDGET_KEYS.map(key => {
      const value = input.budget[key];
      if (!Number.isSafeInteger(value) || value < 0 || value > 1_000_000) {
        throw new Error('budget invalid');
      }
      return [key, value];
    }),
  ) as unknown as PromptRunShadowModeBindingSeed['budget'];
  if (budget.parallelismBudget > Math.max(1, budget.workerBudget)) {
    throw new Error('budget relationship invalid');
  }
  return deepFreeze({
    schemaVersion: 1,
    mode: input.mode as PromptRunShadowModeBindingSeed['mode'],
    policyVersion: input.policyVersion,
    workstreams: [...input.workstreams] as PromptRunShadowModeBindingSeed['workstreams'],
    capabilityRequests,
    capabilityDecision: {
      decision:
        decision.decision as PromptRunShadowModeBindingSeed['capabilityDecision']['decision'],
      allowedCapabilityIds: [
        ...decision.allowedCapabilityIds,
      ] as PromptRunShadowModeBindingSeed['capabilityDecision']['allowedCapabilityIds'],
      degradedCapabilityIds: [
        ...decision.degradedCapabilityIds,
      ] as PromptRunShadowModeBindingSeed['capabilityDecision']['degradedCapabilityIds'],
      deniedCapabilityIds: [
        ...decision.deniedCapabilityIds,
      ] as PromptRunShadowModeBindingSeed['capabilityDecision']['deniedCapabilityIds'],
      requiredActions: [...decision.requiredActions],
      ...(decision.stopCondition === undefined
        ? {}
        : {
            stopCondition: decision.stopCondition as NonNullable<
              PromptRunShadowModeBindingSeed['capabilityDecision']['stopCondition']
            >,
          }),
      zeroGrant: true,
    },
    workspaceStatus: input.workspaceStatus,
    budget,
    evidenceRefs,
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  });
}

function exactPlainObject(
  value: unknown,
  required: readonly string[],
  optional: readonly string[] = [],
): void {
  if (
    value === null ||
    typeof value !== 'object' ||
    Object.getPrototypeOf(value) !== Object.prototype
  ) {
    throw new Error('binding material invalid');
  }
  const keys = Reflect.ownKeys(value);
  const allowed = [...required, ...optional];
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (
    required.some(key => !keys.includes(key)) ||
    keys.some(key => typeof key !== 'string' || !allowed.includes(key)) ||
    keys.some(key => {
      const descriptor = descriptors[key as string];
      return descriptor === undefined || !('value' in descriptor) || descriptor.enumerable !== true;
    })
  ) {
    throw new Error('binding material invalid');
  }
}

function exactPlainArray(value: unknown): asserts value is readonly unknown[] {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) {
    throw new Error('binding material invalid');
  }
  const keys = Reflect.ownKeys(value);
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (
    value.length > 64 ||
    keys.length !== value.length + 1 ||
    keys.some(key => {
      if (key === 'length') return false;
      if (typeof key !== 'string' || !/^(0|[1-9][0-9]*)$/.test(key)) return true;
      const descriptor = descriptors[key];
      return (
        Number(key) >= value.length ||
        descriptor === undefined ||
        !('value' in descriptor) ||
        descriptor.enumerable !== true
      );
    })
  ) {
    throw new Error('binding material invalid');
  }
}

function copiedValueFreeRefs(value: readonly string[], allowEmpty: boolean): readonly string[] {
  exactPlainArray(value);
  if (
    (!allowEmpty && value.length === 0) ||
    value.some(ref => !/^[a-z0-9][a-z0-9:._-]{0,159}$/i.test(ref)) ||
    new Set(value).size !== value.length
  ) {
    throw new Error('binding evidence invalid');
  }
  return [...value];
}

function deepFreeze<T>(value: T): T {
  if (Array.isArray(value)) value.forEach(deepFreeze);
  else if (value !== null && typeof value === 'object') Object.values(value).forEach(deepFreeze);
  return Object.freeze(value);
}

const MODES = [
  'communication',
  'investigation',
  'single_task',
  'loop',
  'orchestration',
  'session_control',
] as const;
const WORKSTREAMS = [
  'planning',
  'design',
  'implementation',
  'frontend_implementation',
  'backend_implementation',
  'review',
] as const;
const CAPABILITIES = [
  'model_inference',
  'context_retrieval',
  'workspace_read',
  'artifact_write',
  'workspace_write',
  'command_execute',
  'network_access',
  'mcp_use',
  'agent_dispatch',
  'agent_delegate',
  'validation_execute',
  'commit_create',
  'pr_integrate',
  'external_action',
  'session_observe',
  'session_control',
] as const;
const DECISIONS = [
  'allow',
  'allow_degraded',
  'require_context',
  'require_approval',
  'block',
] as const;
const REQUIRED_ACTIONS = [
  'owner_approval_required',
  'workspace_read_authority_required',
  'workspace_write_authority_required',
] as const;
const STOP_CONDITIONS = [
  'before_workspace_read',
  'before_workspace_write',
  'before_external_edge',
] as const;
const BUDGET_KEYS = [
  'contextTokenBudget',
  'costBudget',
  'workerBudget',
  'retryBudget',
  'loopBudget',
  'parallelismBudget',
] as const;
