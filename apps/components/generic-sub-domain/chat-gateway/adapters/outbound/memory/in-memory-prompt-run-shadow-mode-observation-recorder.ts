import type {
  PromptRunShadowComparisonAxisObservation,
  PromptRunShadowLegacyAutoRouteObserver,
  PromptRunShadowModeObservation,
  PromptRunShadowModeObservationRecorder,
} from '../../../application/ports/outbound/run/prompt-run-shadow-mode-observation-recorder.js';
import { PromptRunShadowMismatchClassifier } from '../../../domain/prompt-run/index.js';

export class InMemoryPromptRunShadowModeObservationRecorder
  implements PromptRunShadowModeObservationRecorder, PromptRunShadowLegacyAutoRouteObserver
{
  private readonly records = new Map<string, PromptRunShadowModeObservation>();
  private readonly mismatches = new PromptRunShadowMismatchClassifier();

  constructor(private readonly capacity = 256) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new Error('shadow mode recorder capacity invalid');
    }
  }

  record(input: PromptRunShadowModeObservation): void {
    assertObservation(input);
    const record: PromptRunShadowModeObservation = deepFreeze({
      schemaVersion: 1,
      policyVersion: input.policyVersion,
      requestRefId: input.requestRefId,
      purpose: input.purpose,
      confidenceBand: input.confidenceBand,
      selectedMode: input.selectedMode,
      selectionSource: input.selectionSource,
      workstreams: [...input.workstreams],
      capabilityIds: [...input.capabilityIds],
      trustedEvidenceCount: input.trustedEvidenceCount,
      workspaceStatus: input.workspaceStatus,
      authorityLookupExpected: input.authorityLookupExpected,
      enforcementPosture: input.enforcementPosture,
      comparisonAxes: input.comparisonAxes.map(axis => ({
        axis: axis.axis,
        status: axis.status,
        mismatches: [...axis.mismatches],
      })),
      mismatches: [...input.mismatches],
      zeroGrant: input.zeroGrant,
      hardSafety: input.hardSafety,
      finalEdgeEnforcement: input.finalEdgeEnforcement,
      rollbackOwner: 'chat-gateway-compatibility',
      rollbackDisposition: 'disable-shadow-observer',
    });
    if (!this.records.has(input.requestRefId) && this.records.size >= this.capacity) {
      const oldest = this.records.keys().next().value as string | undefined;
      if (oldest !== undefined) this.records.delete(oldest);
    }
    this.records.set(input.requestRefId, record);
  }

  observe(input: { readonly requestRefId: string; readonly autoRouteSelected: boolean }): void {
    assertLegacyAutoRouteObservation(input);
    const current = this.records.get(input.requestRefId);
    if (current === undefined) return;
    const legacyMismatch = this.mismatches.legacyAutoRoute(input.autoRouteSelected);
    const comparisonAxes = current.comparisonAxes.map(axis => {
      if (axis.axis !== 'route') return axis;
      const retained = axis.mismatches.filter(
        mismatch => mismatch !== 'legacy_auto_route_without_mode_authority',
      );
      const mismatches = legacyMismatch === undefined ? retained : [...retained, legacyMismatch];
      const derivationUnavailable = current.mismatches.includes(
        'shadow_profile_derivation_unavailable',
      );
      return {
        axis: axis.axis,
        status:
          mismatches.length > 0
            ? ('mismatch' as const)
            : axis.status === 'unknown' || derivationUnavailable
              ? ('unknown' as const)
              : ('aligned' as const),
        mismatches,
      };
    });
    this.record({
      ...current,
      comparisonAxes,
      mismatches: canonicalObservationMismatches(
        comparisonAxes,
        current.mismatches.includes('shadow_profile_derivation_unavailable'),
      ),
    });
  }

  snapshot(requestRefId: string): PromptRunShadowModeObservation | undefined {
    return this.records.get(requestRefId);
  }
}

function assertLegacyAutoRouteObservation(input: {
  readonly requestRefId: string;
  readonly autoRouteSelected: boolean;
}): void {
  if (
    Object.getPrototypeOf(input) !== Object.prototype ||
    !hasExactOwnDataKeys(input, ['autoRouteSelected', 'requestRefId']) ||
    !isServerRequestRef(input.requestRefId) ||
    typeof input.autoRouteSelected !== 'boolean'
  ) {
    throw new Error('legacy auto-route observation invalid');
  }
}

function hasExactOwnDataKeys(input: object, expected: readonly string[]): boolean {
  const descriptors = Object.getOwnPropertyDescriptors(input);
  const keys = Reflect.ownKeys(input);
  return (
    keys.length === expected.length &&
    keys.every(
      key =>
        typeof key === 'string' &&
        expected.includes(key) &&
        descriptors[key] !== undefined &&
        'value' in descriptors[key]! &&
        descriptors[key]!.enumerable === true,
    )
  );
}

function assertObservation(input: PromptRunShadowModeObservation): void {
  assertExactObservationShape(input);
  if (!isServerRequestRef(input.requestRefId)) {
    throw new Error('shadow observation correlation invalid');
  }
  if (!Number.isInteger(input.trustedEvidenceCount) || input.trustedEvidenceCount < 0) {
    throw new Error('shadow observation evidence count invalid');
  }
  if (!isValueFreePolicyVersion(input.policyVersion)) {
    throw new Error('shadow observation policy version invalid');
  }
  if (
    !PURPOSES.includes(input.purpose) ||
    !CONFIDENCE_BANDS.includes(input.confidenceBand) ||
    !MODES.includes(input.selectedMode) ||
    !SELECTION_SOURCES.includes(input.selectionSource) ||
    !WORKSPACE_STATUSES.includes(input.workspaceStatus) ||
    !ENFORCEMENT_POSTURES.includes(input.enforcementPosture) ||
    input.workstreams.some(value => !WORKSTREAMS.includes(value)) ||
    input.capabilityIds.some(value => !CAPABILITIES.includes(value)) ||
    input.mismatches.some(value => !MISMATCHES.includes(value))
  ) {
    throw new Error('shadow observation vocabulary invalid');
  }
  assertComparison(input.comparisonAxes, input.mismatches);
  if (
    !hasValidSafetyTuple(input) ||
    input.rollbackOwner !== 'chat-gateway-compatibility' ||
    input.rollbackDisposition !== 'disable-shadow-observer'
  ) {
    throw new Error('shadow observation safety marker invalid');
  }
}

function assertExactObservationShape(input: PromptRunShadowModeObservation): void {
  if (Object.getPrototypeOf(input) !== Object.prototype) {
    throw new Error('shadow observation material invalid');
  }
  const descriptors = Object.getOwnPropertyDescriptors(input);
  const ownKeys = Reflect.ownKeys(input);
  if (
    ownKeys.length !== OBSERVATION_KEYS.length ||
    ownKeys.some(
      key => typeof key !== 'string' || !(OBSERVATION_KEYS as readonly string[]).includes(key),
    ) ||
    OBSERVATION_KEYS.some(key => {
      const descriptor = descriptors[key];
      return descriptor === undefined || !('value' in descriptor) || descriptor.enumerable !== true;
    })
  ) {
    throw new Error('shadow observation material invalid');
  }
  assertPlainArray(input.workstreams);
  assertPlainArray(input.capabilityIds);
  assertPlainArray(input.comparisonAxes);
  assertPlainArray(input.mismatches);
}

function assertComparison(
  axes: readonly PromptRunShadowComparisonAxisObservation[],
  mismatches: PromptRunShadowModeObservation['mismatches'],
): void {
  if (axes.length !== COMPARISON_AXES.length || new Set(mismatches).size !== mismatches.length) {
    throw new Error('shadow observation comparison invalid');
  }
  axes.forEach((axis, index) => {
    if (
      Object.getPrototypeOf(axis) !== Object.prototype ||
      !hasExactOwnDataKeys(axis, ['axis', 'mismatches', 'status']) ||
      axis.axis !== COMPARISON_AXES[index] ||
      !COMPARISON_STATUSES.includes(axis.status)
    ) {
      throw new Error('shadow observation comparison invalid');
    }
    assertPlainArray(axis.mismatches);
    const allowed = AXIS_MISMATCHES[axis.axis];
    if (
      new Set(axis.mismatches).size !== axis.mismatches.length ||
      !isOrderedSubset(axis.mismatches, allowed) ||
      (axis.status === 'mismatch' && axis.mismatches.length === 0) ||
      (axis.status !== 'mismatch' && axis.mismatches.length !== 0)
    ) {
      throw new Error('shadow observation comparison invalid');
    }
  });
  const derivationUnavailable = mismatches.includes('shadow_profile_derivation_unavailable');
  const expected = canonicalObservationMismatches(axes, derivationUnavailable);
  if (!sameValues(mismatches, expected)) {
    throw new Error('shadow observation comparison invalid');
  }
  if (
    derivationUnavailable &&
    axes.some(
      axis =>
        (axis.axis !== 'route' && axis.status !== 'unknown') ||
        (axis.axis === 'route' &&
          (axis.status === 'aligned' ||
            axis.mismatches.some(
              mismatch => mismatch !== 'legacy_auto_route_without_mode_authority',
            ))),
    )
  ) {
    throw new Error('shadow observation comparison invalid');
  }
}

function isOrderedSubset(values: readonly string[], canonical: readonly string[]): boolean {
  let previous = -1;
  return values.every(value => {
    const index = canonical.indexOf(value);
    if (index <= previous) return false;
    previous = index;
    return true;
  });
}

function canonicalObservationMismatches(
  axes: readonly PromptRunShadowComparisonAxisObservation[],
  derivationUnavailable: boolean,
): PromptRunShadowModeObservation['mismatches'] {
  const attributed = axes.flatMap(axis => axis.mismatches);
  if (derivationUnavailable) attributed.push('shadow_profile_derivation_unavailable');
  if (attributed.length > 0) return attributed;
  return axes.some(axis => axis.status === 'unknown') ? [] : ['aligned'];
}

function sameValues(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function assertPlainArray(value: unknown): asserts value is readonly unknown[] {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) {
    throw new Error('shadow observation material invalid');
  }
  const descriptors = Object.getOwnPropertyDescriptors(value) as Record<
    string,
    PropertyDescriptor | undefined
  >;
  const ownKeys = Reflect.ownKeys(value);
  const length = descriptors['length']?.value;
  if (
    !Number.isSafeInteger(length) ||
    length < 0 ||
    ownKeys.length !== length + 1 ||
    ownKeys.some(key => {
      if (key === 'length') return false;
      if (typeof key !== 'string' || !/^(0|[1-9][0-9]*)$/.test(key)) return true;
      const index = Number(key);
      const descriptor = descriptors[key];
      return (
        index >= length ||
        descriptor === undefined ||
        !('value' in descriptor) ||
        descriptor.enumerable !== true
      );
    })
  ) {
    throw new Error('shadow observation material invalid');
  }
}

function hasValidSafetyTuple(input: PromptRunShadowModeObservation): boolean {
  return (
    (input.zeroGrant === true &&
      input.hardSafety === 'preserved' &&
      input.finalEdgeEnforcement === 'required') ||
    (input.zeroGrant === 'unavailable' &&
      input.hardSafety === 'unavailable' &&
      input.finalEdgeEnforcement === 'unavailable')
  );
}

function isValueFreePolicyVersion(value: string): boolean {
  return /^[a-z0-9][a-z0-9:._-]{0,159}$/i.test(value);
}

const PURPOSES = ['communication', 'task', 'loop', 'workflow_control', 'unavailable'] as const;
const CONFIDENCE_BANDS = ['low', 'medium', 'high', 'unavailable'] as const;
const MODES = [
  'communication',
  'investigation',
  'single_task',
  'loop',
  'orchestration',
  'session_control',
] as const;
const SELECTION_SOURCES = [
  'trusted_request',
  'trusted_session_default',
  'conversation_purpose',
  'communication_fallback',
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
const WORKSPACE_STATUSES = ['not_requested', 'unavailable', 'present_untrusted'] as const;
const ENFORCEMENT_POSTURES = ['enforced', 'development_open'] as const;
const COMPARISON_AXES = [
  'route',
  'topology',
  'tier',
  'workstream_role',
  'workspace',
  'rejected_selection',
] as const;
const COMPARISON_STATUSES = ['aligned', 'mismatch', 'unknown'] as const;
const AXIS_MISMATCHES = {
  route: [
    'legacy_status_planning_expansion',
    'legacy_workspace_edit_front_back_expansion',
    'legacy_auto_route_without_mode_authority',
  ],
  topology: ['legacy_topology_differs_from_shadow_workflow'],
  tier: ['legacy_model_tier_differs_from_shadow_profile'],
  workstream_role: [
    'legacy_design_without_explicit_capability',
    'legacy_specialist_claim_without_canonical_workstream',
  ],
  workspace: ['legacy_workspace_resolution_when_not_requested'],
  rejected_selection: ['shadow_selection_rejected'],
} as const;
const MISMATCHES = [
  'aligned',
  'legacy_status_planning_expansion',
  'legacy_workspace_edit_front_back_expansion',
  'legacy_design_without_explicit_capability',
  'legacy_specialist_claim_without_canonical_workstream',
  'legacy_auto_route_without_mode_authority',
  'legacy_topology_differs_from_shadow_workflow',
  'legacy_model_tier_differs_from_shadow_profile',
  'legacy_workspace_resolution_when_not_requested',
  'shadow_selection_rejected',
  'shadow_profile_derivation_unavailable',
] as const;

const OBSERVATION_KEYS = [
  'schemaVersion',
  'policyVersion',
  'requestRefId',
  'purpose',
  'confidenceBand',
  'selectedMode',
  'selectionSource',
  'workstreams',
  'capabilityIds',
  'trustedEvidenceCount',
  'workspaceStatus',
  'authorityLookupExpected',
  'enforcementPosture',
  'comparisonAxes',
  'mismatches',
  'zeroGrant',
  'hardSafety',
  'finalEdgeEnforcement',
  'rollbackOwner',
  'rollbackDisposition',
] as const;

function isServerRequestRef(value: string): boolean {
  return /^req-[a-z0-9][a-z0-9._-]{0,155}$/i.test(value);
}

function deepFreeze<T>(value: T): T {
  if (Array.isArray(value)) {
    value.forEach(deepFreeze);
  } else if (value !== null && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze);
  }
  return Object.freeze(value);
}
