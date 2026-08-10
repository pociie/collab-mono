export type PromptRunShadowMismatchCategory =
  | 'aligned'
  | 'legacy_status_planning_expansion'
  | 'legacy_workspace_edit_front_back_expansion'
  | 'legacy_design_without_explicit_capability'
  | 'legacy_specialist_claim_without_canonical_workstream'
  | 'legacy_auto_route_without_mode_authority'
  | 'legacy_topology_differs_from_shadow_workflow'
  | 'legacy_model_tier_differs_from_shadow_profile'
  | 'legacy_workspace_resolution_when_not_requested'
  | 'shadow_selection_rejected'
  | 'shadow_profile_derivation_unavailable';

export type PromptRunShadowModelQualityClass = 'economy' | 'balanced' | 'frontier';
export type PromptRunShadowCanonicalReasoningEffort =
  | 'none'
  | 'low'
  | 'medium'
  | 'high'
  | 'xhigh'
  | 'max';

export type PromptRunAgentRuntimeModelDecisionEvidence =
  | {
      readonly status: 'decision_created';
      readonly assignmentRef: string;
      readonly contractRevision: string;
      readonly decisionRef: string;
      readonly qualityClass: PromptRunShadowModelQualityClass;
      readonly canonicalReasoningEffort: PromptRunShadowCanonicalReasoningEffort;
      readonly narrowingOutcome: 'not_requested' | 'satisfied' | 'rejected' | 'unknown';
      readonly budgetOutcome: 'within_budget' | 'exceeded' | 'unknown';
      readonly authorityEffect: 'none';
    }
  | {
      readonly status: 'unavailable';
      readonly reason:
        | 'missing_projection'
        | 'no_compatible_candidate'
        | 'quality_class_unavailable'
        | 'persistence_unavailable'
        | 'invalid_evidence';
      readonly decisionRef: 'unknown';
      readonly qualityClass: 'unknown';
      readonly canonicalReasoningEffort: 'unknown';
      readonly narrowingOutcome: 'unknown';
      readonly budgetOutcome: 'unknown';
      readonly authorityEffect: 'none';
    };

export const PROMPT_RUN_AGENT_RUNTIME_MODEL_DECISION_EVIDENCE_UNAVAILABLE: PromptRunAgentRuntimeModelDecisionEvidence =
  Object.freeze({
    status: 'unavailable',
    reason: 'missing_projection',
    decisionRef: 'unknown',
    qualityClass: 'unknown',
    canonicalReasoningEffort: 'unknown',
    narrowingOutcome: 'unknown',
    budgetOutcome: 'unknown',
    authorityEffect: 'none',
  });

export type PromptRunShadowMismatchAxis =
  | 'route'
  | 'topology'
  | 'tier'
  | 'workstream_role'
  | 'workspace'
  | 'rejected_selection';

export interface PromptRunShadowMismatchAxisObservation {
  readonly axis: PromptRunShadowMismatchAxis;
  readonly status: 'aligned' | 'mismatch' | 'unknown';
  readonly mismatches: readonly PromptRunShadowMismatchCategory[];
}

export interface PromptRunShadowMismatchComparison {
  readonly axes: readonly PromptRunShadowMismatchAxisObservation[];
  readonly mismatches: readonly PromptRunShadowMismatchCategory[];
}

export interface PromptRunShadowProfileComparison {
  readonly workflow: string;
  readonly workstreams: readonly string[];
  readonly workspaceStatus: string;
}

export interface PromptRunShadowMismatchComparisonInput {
  readonly selectionRejected: boolean;
  readonly modelDecisionEvidence: PromptRunAgentRuntimeModelDecisionEvidence;
  readonly shadow: PromptRunShadowProfileComparison;
  readonly legacy: {
    readonly routeKind: string;
    readonly topology: string;
    readonly modelTier?: string;
    readonly selectedAgentRoles: readonly string[];
    readonly workspaceLookupPerformed: boolean;
  };
}

export class PromptRunShadowMismatchClassifier {
  compare(input: PromptRunShadowMismatchComparisonInput): PromptRunShadowMismatchComparison {
    const evidence = validatedModelDecisionEvidence(input.modelDecisionEvidence);
    const workstreams = input.shadow.workstreams;
    const routeMismatches: PromptRunShadowMismatchCategory[] = [];
    const workstreamMismatches: PromptRunShadowMismatchCategory[] = [];

    if (input.legacy.routeKind === 'status_query') {
      routeMismatches.push('legacy_status_planning_expansion');
    }
    if (input.legacy.routeKind === 'workspace_edit_plan') {
      routeMismatches.push('legacy_workspace_edit_front_back_expansion');
    }
    if (
      input.legacy.selectedAgentRoles.some(role => role.toLowerCase() === 'design') &&
      !workstreams.includes('design')
    ) {
      workstreamMismatches.push('legacy_design_without_explicit_capability');
    }
    if (input.legacy.selectedAgentRoles.length > 0 && workstreams.length === 0) {
      workstreamMismatches.push('legacy_specialist_claim_without_canonical_workstream');
    }

    const tierStatus = tierComparisonStatus(evidence, input.legacy.modelTier);
    const rejectedSelectionStatus = selectionComparisonStatus(evidence, input.selectionRejected);
    const axes = Object.freeze([
      axis('route', routeMismatches),
      axis(
        'topology',
        input.shadow.workflow === input.legacy.topology
          ? []
          : ['legacy_topology_differs_from_shadow_workflow'],
      ),
      axis(
        'tier',
        tierStatus === 'mismatch' ? ['legacy_model_tier_differs_from_shadow_profile'] : [],
        tierStatus,
      ),
      axis('workstream_role', workstreamMismatches),
      axis(
        'workspace',
        input.legacy.workspaceLookupPerformed && input.shadow.workspaceStatus === 'not_requested'
          ? ['legacy_workspace_resolution_when_not_requested']
          : [],
      ),
      axis(
        'rejected_selection',
        rejectedSelectionStatus === 'mismatch' ? ['shadow_selection_rejected'] : [],
        rejectedSelectionStatus,
      ),
    ]);
    const mismatches = axes.flatMap(observation => observation.mismatches);
    return Object.freeze({
      axes,
      mismatches: Object.freeze(mismatches.length === 0 ? (['aligned'] as const) : [...mismatches]),
    });
  }

  classify(input: PromptRunShadowMismatchComparisonInput) {
    return this.compare(input).mismatches;
  }

  legacyAutoRoute(autoRouteSelected: boolean): PromptRunShadowMismatchCategory | undefined {
    return autoRouteSelected ? 'legacy_auto_route_without_mode_authority' : undefined;
  }
}

function axis(
  name: PromptRunShadowMismatchAxis,
  mismatches: readonly PromptRunShadowMismatchCategory[],
  status: PromptRunShadowMismatchAxisObservation['status'] = mismatches.length === 0
    ? 'aligned'
    : 'mismatch',
): PromptRunShadowMismatchAxisObservation {
  return Object.freeze({ axis: name, status, mismatches: Object.freeze([...mismatches]) });
}

function tierComparisonStatus(
  evidence: PromptRunAgentRuntimeModelDecisionEvidence,
  legacyTier: string | undefined,
): PromptRunShadowMismatchAxisObservation['status'] {
  if (evidence.status === 'unavailable' || legacyTier === undefined) return 'unknown';
  return legacyTier === legacyTierForQualityClass(evidence.qualityClass) ? 'aligned' : 'mismatch';
}

function selectionComparisonStatus(
  evidence: PromptRunAgentRuntimeModelDecisionEvidence,
  legacySelectionRejected: boolean,
): PromptRunShadowMismatchAxisObservation['status'] {
  if (
    legacySelectionRejected ||
    (evidence.status === 'unavailable' && evidence.reason === 'no_compatible_candidate') ||
    (evidence.status === 'decision_created' &&
      (evidence.narrowingOutcome === 'rejected' || evidence.budgetOutcome === 'exceeded'))
  ) {
    return 'mismatch';
  }
  if (
    evidence.status === 'unavailable' ||
    evidence.narrowingOutcome === 'unknown' ||
    evidence.budgetOutcome === 'unknown'
  ) {
    return 'unknown';
  }
  return 'aligned';
}

function legacyTierForQualityClass(qualityClass: PromptRunShadowModelQualityClass): string {
  if (qualityClass === 'economy') return 'small';
  if (qualityClass === 'frontier') return 'strong';
  return 'default';
}

function validatedModelDecisionEvidence(
  evidence: PromptRunAgentRuntimeModelDecisionEvidence,
): PromptRunAgentRuntimeModelDecisionEvidence {
  if (
    evidence === null ||
    typeof evidence !== 'object' ||
    Object.getPrototypeOf(evidence) !== Object.prototype
  ) {
    return invalidEvidence();
  }
  if (evidence.status === 'unavailable') {
    if (
      !exactKeys(evidence, [
        'status',
        'reason',
        'decisionRef',
        'qualityClass',
        'canonicalReasoningEffort',
        'narrowingOutcome',
        'budgetOutcome',
        'authorityEffect',
      ]) ||
      ![
        'missing_projection',
        'no_compatible_candidate',
        'quality_class_unavailable',
        'persistence_unavailable',
        'invalid_evidence',
      ].includes(evidence.reason) ||
      evidence.decisionRef !== 'unknown' ||
      evidence.qualityClass !== 'unknown' ||
      evidence.canonicalReasoningEffort !== 'unknown' ||
      evidence.narrowingOutcome !== 'unknown' ||
      evidence.budgetOutcome !== 'unknown' ||
      evidence.authorityEffect !== 'none'
    ) {
      return invalidEvidence();
    }
    return evidence;
  }
  if (
    !exactKeys(evidence, [
      'status',
      'assignmentRef',
      'contractRevision',
      'decisionRef',
      'qualityClass',
      'canonicalReasoningEffort',
      'narrowingOutcome',
      'budgetOutcome',
      'authorityEffect',
    ]) ||
    evidence.authorityEffect !== 'none' ||
    !safeRef(evidence.assignmentRef) ||
    !safeRef(evidence.contractRevision) ||
    !safeRef(evidence.decisionRef) ||
    !['economy', 'balanced', 'frontier'].includes(evidence.qualityClass) ||
    !['none', 'low', 'medium', 'high', 'xhigh', 'max'].includes(
      evidence.canonicalReasoningEffort,
    ) ||
    !['not_requested', 'satisfied', 'rejected', 'unknown'].includes(evidence.narrowingOutcome) ||
    !['within_budget', 'exceeded', 'unknown'].includes(evidence.budgetOutcome)
  ) {
    return invalidEvidence();
  }
  return evidence;
}

function invalidEvidence(): PromptRunAgentRuntimeModelDecisionEvidence {
  return Object.freeze({
    ...PROMPT_RUN_AGENT_RUNTIME_MODEL_DECISION_EVIDENCE_UNAVAILABLE,
    reason: 'invalid_evidence',
  });
}

function exactKeys(value: object, expected: readonly string[]): boolean {
  const keys = Reflect.ownKeys(value);
  return (
    keys.length === expected.length &&
    keys.every(key => typeof key === 'string' && expected.includes(key))
  );
}

function safeRef(value: string): boolean {
  return /^[a-z0-9][a-z0-9:._-]{0,159}$/i.test(value);
}
