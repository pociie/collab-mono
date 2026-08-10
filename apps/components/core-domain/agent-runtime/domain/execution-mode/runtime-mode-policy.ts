import type { RuntimeEnforcementMode } from '../decision-gate/runtime-enforcement-posture.js';
import {
  harnessExecutionModeFrom,
  type HarnessExecutionMode,
  RuntimeModeContractError,
} from './harness-execution-mode.js';

export const RUNTIME_MODE_POLICY_VERSION = 'ai-execution-mode-catalog-v1' as const;

export type RuntimeModePolicyVersion = typeof RUNTIME_MODE_POLICY_VERSION;

export const RUNTIME_WORKSTREAM_CAPABILITIES = [
  'planning',
  'design',
  'implementation',
  'frontend_implementation',
  'backend_implementation',
  'review',
] as const;

export type RuntimeWorkstreamCapability = (typeof RUNTIME_WORKSTREAM_CAPABILITIES)[number];

export const RUNTIME_CAPABILITY_IDS = [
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

export type RuntimeCapabilityId = (typeof RUNTIME_CAPABILITY_IDS)[number];

export interface RuntimeCapabilityRequest {
  readonly capabilityId: RuntimeCapabilityId;
  readonly requirement: 'required' | 'optional';
  readonly evidenceRefs: readonly string[];
}

export interface RuntimeModeBudgetSnapshot {
  readonly contextTokenBudget: number;
  readonly costBudget: number;
  readonly workerBudget: number;
  readonly retryBudget: number;
  readonly loopBudget: number;
  readonly parallelismBudget: number;
}

export type RuntimeModelTier = 'small' | 'default' | 'strong';
export type RuntimeReasoningEffort = 'low' | 'medium' | 'high';
export type RuntimeWorkflowShape = 'direct' | 'single' | 'loop' | 'orchestrated_loop';
export type RuntimeWorkspaceRequirement = 'none' | 'optional' | 'required';

export interface RuntimeModeProfile {
  readonly policyVersion: RuntimeModePolicyVersion;
  readonly mode: HarnessExecutionMode;
  readonly modelTier: RuntimeModelTier;
  readonly reasoningEffort: RuntimeReasoningEffort;
  readonly workflow: RuntimeWorkflowShape;
  readonly workspaceRequirement: RuntimeWorkspaceRequirement;
  readonly capabilityRequests: readonly RuntimeCapabilityRequest[];
  readonly budget: RuntimeModeBudgetSnapshot;
  readonly zeroGrant: true;
  readonly hardSafety: 'preserved';
  readonly finalEdgeEnforcement: 'required';
}

export type WorkspaceCapabilityState =
  | { readonly status: 'not_requested' }
  | { readonly status: 'unavailable' }
  | { readonly status: 'present_untrusted'; readonly root: string }
  | {
      readonly status: 'read_authorized';
      readonly root: string;
      readonly authorityRef: string;
    }
  | {
      readonly status: 'write_authorized';
      readonly root: string;
      readonly authorityRef: string;
    };

export type ModeGateDecision =
  | 'allow'
  | 'allow_degraded'
  | 'require_context'
  | 'require_approval'
  | 'block';

export interface RuntimeCapabilityDecisionSnapshot {
  readonly decision: ModeGateDecision;
  readonly allowedCapabilityIds: readonly RuntimeCapabilityId[];
  readonly degradedCapabilityIds: readonly RuntimeCapabilityId[];
  readonly deniedCapabilityIds: readonly RuntimeCapabilityId[];
  readonly requiredActions: readonly string[];
  readonly stopCondition?:
    | 'before_workspace_read'
    | 'before_workspace_write'
    | 'before_external_edge';
  readonly zeroGrant: true;
}

export interface EffectiveHarnessExecutionEnvelope {
  readonly execution: RuntimeModeProfile;
  readonly workstreams: readonly RuntimeWorkstreamCapability[];
  readonly enforcementPosture: RuntimeEnforcementMode;
  readonly workspace: WorkspaceCapabilityState;
  readonly capabilityDecision: RuntimeCapabilityDecisionSnapshot;
  readonly zeroGrant: true;
  readonly hardSafety: 'preserved';
  readonly finalEdgeEnforcement: 'required';
}

export interface RuntimeModeProfileDerivationInput {
  readonly mode: unknown;
  readonly workstreams?: unknown;
  readonly capabilityRequests?: unknown;
  readonly enforcementPosture?: unknown;
  readonly workspace?: unknown;
  readonly budgetNarrowing?: unknown;
  readonly policyVersion?: unknown;
}

export interface RuntimeCapabilityDecisionValidationInput {
  readonly mode: unknown;
  readonly capabilityRequests: unknown;
  readonly workspace: unknown;
  readonly decision: unknown;
}

export type RuntimeLegacyWorkstreamAlias =
  | 'develop'
  | 'development'
  | 'developer'
  | 'front'
  | 'frontend'
  | 'back'
  | 'backend'
  | 'ui';

export interface RuntimeWorkstreamNormalizationSnapshot {
  readonly source: 'legacy_capability_field';
  readonly policyVersion: RuntimeModePolicyVersion;
  readonly classification: 'canonical' | 'legacy_alias' | 'unrecognized';
  readonly canonicalWorkstream?: RuntimeWorkstreamCapability;
  readonly deprecated: boolean;
  readonly zeroGrant: true;
}

interface RuntimeModePolicyTemplate {
  /** Preserved only to reproduce the legacy public mode profile. */
  readonly legacyModelCompatibility: RuntimeLegacyModelCompatibilityObservation;
  readonly workflow: RuntimeWorkflowShape;
  readonly workspaceRequirement: RuntimeWorkspaceRequirement;
  readonly budget: RuntimeModeBudgetSnapshot;
  readonly supportedCapabilities: readonly RuntimeCapabilityId[];
}

interface RuntimeLegacyModelCompatibilityObservation {
  readonly source: 'mode_policy_legacy_compatibility';
  readonly modelTier: RuntimeModelTier;
  readonly reasoningEffort: RuntimeReasoningEffort;
  readonly authorityEffect: 'none';
}

/**
 * Mode membership governs workflow/capability compatibility only. Historical
 * tier and effort values are retained here solely to preserve legacy reads;
 * they cannot select or widen a provider, model, effort, service, endpoint,
 * capability, or budget.
 */
const MODE_EXECUTION_COMPATIBILITY_POLICY: Readonly<
  Record<HarnessExecutionMode, RuntimeModePolicyTemplate>
> = {
  communication: {
    legacyModelCompatibility: {
      source: 'mode_policy_legacy_compatibility',
      modelTier: 'small',
      reasoningEffort: 'low',
      authorityEffect: 'none',
    },
    workflow: 'direct',
    workspaceRequirement: 'none',
    budget: {
      contextTokenBudget: 8_000,
      costBudget: 1,
      workerBudget: 0,
      retryBudget: 0,
      loopBudget: 0,
      parallelismBudget: 1,
    },
    supportedCapabilities: ['model_inference', 'context_retrieval'],
  },
  investigation: {
    legacyModelCompatibility: {
      source: 'mode_policy_legacy_compatibility',
      modelTier: 'default',
      reasoningEffort: 'medium',
      authorityEffect: 'none',
    },
    workflow: 'single',
    workspaceRequirement: 'optional',
    budget: {
      contextTokenBudget: 32_000,
      costBudget: 4,
      workerBudget: 0,
      retryBudget: 1,
      loopBudget: 0,
      parallelismBudget: 1,
    },
    supportedCapabilities: [
      'model_inference',
      'context_retrieval',
      'workspace_read',
      'network_access',
      'validation_execute',
      'session_observe',
    ],
  },
  single_task: {
    legacyModelCompatibility: {
      source: 'mode_policy_legacy_compatibility',
      modelTier: 'default',
      reasoningEffort: 'medium',
      authorityEffect: 'none',
    },
    workflow: 'single',
    workspaceRequirement: 'optional',
    budget: {
      contextTokenBudget: 24_000,
      costBudget: 3,
      workerBudget: 0,
      retryBudget: 1,
      loopBudget: 0,
      parallelismBudget: 1,
    },
    supportedCapabilities: [
      'model_inference',
      'context_retrieval',
      'workspace_read',
      'artifact_write',
      'workspace_write',
      'command_execute',
      'network_access',
      'mcp_use',
      'validation_execute',
      'commit_create',
    ],
  },
  loop: {
    legacyModelCompatibility: {
      source: 'mode_policy_legacy_compatibility',
      modelTier: 'default',
      reasoningEffort: 'medium',
      authorityEffect: 'none',
    },
    workflow: 'loop',
    workspaceRequirement: 'optional',
    budget: {
      contextTokenBudget: 48_000,
      costBudget: 8,
      workerBudget: 1,
      retryBudget: 2,
      loopBudget: 4,
      parallelismBudget: 1,
    },
    supportedCapabilities: [
      'model_inference',
      'context_retrieval',
      'workspace_read',
      'artifact_write',
      'workspace_write',
      'command_execute',
      'network_access',
      'mcp_use',
      'validation_execute',
      'commit_create',
      'session_observe',
    ],
  },
  orchestration: {
    legacyModelCompatibility: {
      source: 'mode_policy_legacy_compatibility',
      modelTier: 'strong',
      reasoningEffort: 'high',
      authorityEffect: 'none',
    },
    workflow: 'orchestrated_loop',
    workspaceRequirement: 'optional',
    budget: {
      contextTokenBudget: 96_000,
      costBudget: 20,
      workerBudget: 4,
      retryBudget: 3,
      loopBudget: 6,
      parallelismBudget: 4,
    },
    supportedCapabilities: [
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
      'session_observe',
    ],
  },
  session_control: {
    legacyModelCompatibility: {
      source: 'mode_policy_legacy_compatibility',
      modelTier: 'default',
      reasoningEffort: 'medium',
      authorityEffect: 'none',
    },
    workflow: 'single',
    workspaceRequirement: 'none',
    budget: {
      contextTokenBudget: 16_000,
      costBudget: 2,
      workerBudget: 0,
      retryBudget: 1,
      loopBudget: 0,
      parallelismBudget: 1,
    },
    supportedCapabilities: [
      'model_inference',
      'context_retrieval',
      'session_observe',
      'session_control',
      'validation_execute',
    ],
  },
};

const LEGACY_WORKSTREAM_ALIASES: Readonly<
  Record<RuntimeLegacyWorkstreamAlias, RuntimeWorkstreamCapability>
> = {
  develop: 'implementation',
  development: 'implementation',
  developer: 'implementation',
  front: 'frontend_implementation',
  frontend: 'frontend_implementation',
  back: 'backend_implementation',
  backend: 'backend_implementation',
  ui: 'design',
};

export class RuntimeModePolicyCatalog {
  static standard(): RuntimeModePolicyCatalog {
    return new RuntimeModePolicyCatalog();
  }

  version(): RuntimeModePolicyVersion {
    return RUNTIME_MODE_POLICY_VERSION;
  }

  derive(input: RuntimeModeProfileDerivationInput): EffectiveHarnessExecutionEnvelope {
    assertPolicyVersion(input.policyVersion);
    const mode = harnessExecutionModeFrom(input.mode);
    const template = MODE_EXECUTION_COMPATIBILITY_POLICY[mode];
    const workstreams = workstreamsFrom(input.workstreams, mode);
    const capabilityRequests = capabilityRequestsFrom(input.capabilityRequests, template);
    const workspace = workspaceCapabilityStateFrom(input.workspace);
    assertWorkspaceCapabilityConsistency(capabilityRequests, workspace);
    const enforcementPosture = enforcementPostureFrom(input.enforcementPosture);
    const budget = narrowedBudgetFrom(input.budgetNarrowing, template.budget);
    const capabilityDecision = capabilityDecisionFor({
      requests: capabilityRequests,
      workspace,
    });

    return cloneEnvelope({
      execution: {
        policyVersion: RUNTIME_MODE_POLICY_VERSION,
        mode,
        modelTier: template.legacyModelCompatibility.modelTier,
        reasoningEffort: template.legacyModelCompatibility.reasoningEffort,
        workflow: template.workflow,
        workspaceRequirement: template.workspaceRequirement,
        capabilityRequests,
        budget,
        zeroGrant: true,
        hardSafety: 'preserved',
        finalEdgeEnforcement: 'required',
      },
      workstreams,
      enforcementPosture,
      workspace,
      capabilityDecision,
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    });
  }
}

export function validateRuntimeCapabilityDecision(
  input: RuntimeCapabilityDecisionValidationInput,
): RuntimeCapabilityDecisionSnapshot {
  const supplied = capabilityDecisionSnapshotFrom(input.decision);
  const canonical = RuntimeModePolicyCatalog.standard().derive({
    mode: input.mode,
    capabilityRequests: input.capabilityRequests,
    workspace: input.workspace,
  }).capabilityDecision;
  if (!capabilityDecisionsEqual(supplied, canonical)) {
    throw new RuntimeModeContractError('transition_material_invalid');
  }
  return canonical;
}

export function normalizeRuntimeWorkstreamCapability(
  value: unknown,
  source: 'legacy_capability_field',
): RuntimeWorkstreamNormalizationSnapshot {
  if (typeof value !== 'string' || !value.trim()) {
    throw new RuntimeModeContractError('workstream_material_invalid');
  }
  const normalized = value.trim().toLowerCase();
  const canonical = RUNTIME_WORKSTREAM_CAPABILITIES.find(item => item === normalized);
  if (canonical) {
    return Object.freeze({
      source,
      policyVersion: RUNTIME_MODE_POLICY_VERSION,
      classification: 'canonical',
      canonicalWorkstream: canonical,
      deprecated: false,
      zeroGrant: true,
    });
  }
  const alias = LEGACY_WORKSTREAM_ALIASES[normalized as RuntimeLegacyWorkstreamAlias];
  if (alias) {
    return Object.freeze({
      source,
      policyVersion: RUNTIME_MODE_POLICY_VERSION,
      classification: 'legacy_alias',
      canonicalWorkstream: alias,
      deprecated: true,
      zeroGrant: true,
    });
  }
  return Object.freeze({
    source,
    policyVersion: RUNTIME_MODE_POLICY_VERSION,
    classification: 'unrecognized',
    deprecated: false,
    zeroGrant: true,
  });
}

function assertPolicyVersion(value: unknown): void {
  if (value !== undefined && value !== RUNTIME_MODE_POLICY_VERSION) {
    throw new RuntimeModeContractError('policy_version_mismatch');
  }
}

function isPlainRecord(value: unknown): value is Record<PropertyKey, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    Reflect.getPrototypeOf(value) === Object.prototype
  );
}

function ownValue(record: object, key: PropertyKey): unknown {
  const descriptor = Reflect.getOwnPropertyDescriptor(record, key);
  if (!descriptor || !('value' in descriptor)) return undefined;
  return descriptor.value;
}

function hasOnlyKeys(record: object, keys: readonly string[]): boolean {
  return Reflect.ownKeys(record).every(
    key => typeof key === 'string' && keys.some(allowed => allowed === key),
  );
}

function workstreamsFrom(
  value: unknown,
  mode: HarnessExecutionMode,
): readonly RuntimeWorkstreamCapability[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || Reflect.getPrototypeOf(value) !== Array.prototype) {
    throw new RuntimeModeContractError('workstream_material_invalid');
  }
  const workstreams = value.map(item => {
    if (
      typeof item !== 'string' ||
      !RUNTIME_WORKSTREAM_CAPABILITIES.some(capability => capability === item)
    ) {
      throw new RuntimeModeContractError('workstream_material_invalid');
    }
    return item as RuntimeWorkstreamCapability;
  });
  const unique = [...new Set(workstreams)];
  if (unique.length !== workstreams.length) {
    throw new RuntimeModeContractError('workstream_material_invalid');
  }
  if (
    (mode === 'communication' || mode === 'investigation' || mode === 'session_control') &&
    unique.length > 0
  ) {
    throw new RuntimeModeContractError('workstream_not_allowed_for_mode');
  }
  if (mode === 'single_task' && unique.length > 1) {
    throw new RuntimeModeContractError('workstream_count_exceeded');
  }
  return unique;
}

function capabilityRequestsFrom(
  value: unknown,
  template: RuntimeModePolicyTemplate,
): readonly RuntimeCapabilityRequest[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || Reflect.getPrototypeOf(value) !== Array.prototype) {
    throw new RuntimeModeContractError('capability_material_invalid');
  }
  const requests = value.map(item => capabilityRequestFrom(item));
  const ids = requests.map(request => request.capabilityId);
  if (new Set(ids).size !== ids.length) {
    throw new RuntimeModeContractError('capability_material_invalid');
  }
  if (requests.some(request => !template.supportedCapabilities.includes(request.capabilityId))) {
    if (
      requests.every(
        request =>
          template.supportedCapabilities.includes(request.capabilityId) ||
          request.capabilityId === 'external_action',
      )
    ) {
      return requests;
    }
    throw new RuntimeModeContractError('capability_not_supported_by_mode');
  }
  return requests;
}

function capabilityRequestFrom(value: unknown): RuntimeCapabilityRequest {
  if (
    !isPlainRecord(value) ||
    !hasOnlyKeys(value, ['capabilityId', 'requirement', 'evidenceRefs'])
  ) {
    throw new RuntimeModeContractError('capability_material_invalid');
  }
  const capabilityId = ownValue(value, 'capabilityId');
  const requirement = ownValue(value, 'requirement');
  const evidenceRefs = ownValue(value, 'evidenceRefs');
  if (
    typeof capabilityId !== 'string' ||
    !RUNTIME_CAPABILITY_IDS.some(id => id === capabilityId) ||
    (requirement !== 'required' && requirement !== 'optional') ||
    !isValueFreeRefArray(evidenceRefs)
  ) {
    throw new RuntimeModeContractError('capability_material_invalid');
  }
  return {
    capabilityId: capabilityId as RuntimeCapabilityId,
    requirement,
    evidenceRefs: [...evidenceRefs],
  };
}

function isValueFreeRefArray(value: unknown): value is readonly string[] {
  return (
    Array.isArray(value) &&
    Reflect.getPrototypeOf(value) === Array.prototype &&
    value.length > 0 &&
    value.every(item => typeof item === 'string' && item.trim().length > 0)
  );
}

function capabilityDecisionSnapshotFrom(value: unknown): RuntimeCapabilityDecisionSnapshot {
  const allowedKeys = [
    'decision',
    'allowedCapabilityIds',
    'degradedCapabilityIds',
    'deniedCapabilityIds',
    'requiredActions',
    'stopCondition',
    'zeroGrant',
  ];
  const requiredKeys = allowedKeys.filter(key => key !== 'stopCondition');
  if (!isPlainRecord(value)) {
    throw new RuntimeModeContractError('transition_material_invalid');
  }
  const actualKeys = Reflect.ownKeys(value);
  if (
    actualKeys.some(key => typeof key !== 'string' || !allowedKeys.includes(key)) ||
    requiredKeys.some(key => !actualKeys.includes(key))
  ) {
    throw new RuntimeModeContractError('transition_material_invalid');
  }
  const decision = ownValue(value, 'decision');
  const allowedCapabilityIds = decisionCapabilityIdsFrom(ownValue(value, 'allowedCapabilityIds'));
  const degradedCapabilityIds = decisionCapabilityIdsFrom(ownValue(value, 'degradedCapabilityIds'));
  const deniedCapabilityIds = decisionCapabilityIdsFrom(ownValue(value, 'deniedCapabilityIds'));
  const requiredActions = decisionStringListFrom(ownValue(value, 'requiredActions'));
  const stopCondition = ownValue(value, 'stopCondition');
  if (
    decision !== 'allow' &&
    decision !== 'allow_degraded' &&
    decision !== 'require_context' &&
    decision !== 'require_approval' &&
    decision !== 'block'
  ) {
    throw new RuntimeModeContractError('transition_material_invalid');
  }
  if (
    stopCondition !== undefined &&
    stopCondition !== 'before_workspace_read' &&
    stopCondition !== 'before_workspace_write' &&
    stopCondition !== 'before_external_edge'
  ) {
    throw new RuntimeModeContractError('transition_material_invalid');
  }
  if (
    ownValue(value, 'zeroGrant') !== true ||
    !capabilityBucketsDisjoint([allowedCapabilityIds, degradedCapabilityIds, deniedCapabilityIds])
  ) {
    throw new RuntimeModeContractError('transition_material_invalid');
  }
  return {
    decision,
    allowedCapabilityIds,
    degradedCapabilityIds,
    deniedCapabilityIds,
    requiredActions,
    ...(stopCondition ? { stopCondition } : {}),
    zeroGrant: true,
  };
}

function decisionCapabilityIdsFrom(value: unknown): readonly RuntimeCapabilityId[] {
  if (!Array.isArray(value) || Reflect.getPrototypeOf(value) !== Array.prototype) {
    throw new RuntimeModeContractError('transition_material_invalid');
  }
  const ids = value.map(item => {
    if (typeof item !== 'string' || !RUNTIME_CAPABILITY_IDS.some(id => id === item)) {
      throw new RuntimeModeContractError('transition_material_invalid');
    }
    return item as RuntimeCapabilityId;
  });
  if (new Set(ids).size !== ids.length) {
    throw new RuntimeModeContractError('transition_material_invalid');
  }
  return ids;
}

function decisionStringListFrom(value: unknown): readonly string[] {
  if (
    !Array.isArray(value) ||
    Reflect.getPrototypeOf(value) !== Array.prototype ||
    value.some(item => typeof item !== 'string' || !item.trim())
  ) {
    throw new RuntimeModeContractError('transition_material_invalid');
  }
  const items = value.map(item => (item as string).trim());
  if (new Set(items).size !== items.length) {
    throw new RuntimeModeContractError('transition_material_invalid');
  }
  return items;
}

function capabilityBucketsDisjoint(buckets: readonly (readonly RuntimeCapabilityId[])[]): boolean {
  const seen = new Set<RuntimeCapabilityId>();
  for (const bucket of buckets) {
    for (const capabilityId of bucket) {
      if (seen.has(capabilityId)) return false;
      seen.add(capabilityId);
    }
  }
  return true;
}

function capabilityDecisionsEqual(
  supplied: RuntimeCapabilityDecisionSnapshot,
  canonical: RuntimeCapabilityDecisionSnapshot,
): boolean {
  return (
    supplied.decision === canonical.decision &&
    unorderedStringsEqual(supplied.allowedCapabilityIds, canonical.allowedCapabilityIds) &&
    unorderedStringsEqual(supplied.degradedCapabilityIds, canonical.degradedCapabilityIds) &&
    unorderedStringsEqual(supplied.deniedCapabilityIds, canonical.deniedCapabilityIds) &&
    unorderedStringsEqual(supplied.requiredActions, canonical.requiredActions) &&
    supplied.stopCondition === canonical.stopCondition
  );
}

function unorderedStringsEqual(left: readonly string[], right: readonly string[]): boolean {
  return (
    left.length === right.length &&
    left.every(value => right.some(candidate => candidate === value))
  );
}

function enforcementPostureFrom(value: unknown): RuntimeEnforcementMode {
  if (value === undefined) return 'enforced';
  if (value !== 'enforced' && value !== 'development_open') {
    throw new RuntimeModeContractError('posture_invalid');
  }
  return value;
}

function workspaceCapabilityStateFrom(value: unknown): WorkspaceCapabilityState {
  if (value === undefined) return { status: 'not_requested' };
  if (!isPlainRecord(value)) {
    throw new RuntimeModeContractError('workspace_material_invalid');
  }
  const status = ownValue(value, 'status');
  if (status === 'not_requested' || status === 'unavailable') {
    if (!hasOnlyKeys(value, ['status'])) {
      throw new RuntimeModeContractError('workspace_material_invalid');
    }
    return { status };
  }
  if (status === 'present_untrusted') {
    if (!hasOnlyKeys(value, ['status', 'root'])) {
      throw new RuntimeModeContractError('workspace_material_invalid');
    }
    return { status, root: requiredString(value, 'root', 'workspace_material_invalid') };
  }
  if (status === 'read_authorized' || status === 'write_authorized') {
    if (!hasOnlyKeys(value, ['status', 'root', 'authorityRef'])) {
      throw new RuntimeModeContractError('workspace_material_invalid');
    }
    return {
      status,
      root: requiredString(value, 'root', 'workspace_material_invalid'),
      authorityRef: requiredString(value, 'authorityRef', 'workspace_material_invalid'),
    };
  }
  throw new RuntimeModeContractError('workspace_material_invalid');
}

function assertWorkspaceCapabilityConsistency(
  requests: readonly RuntimeCapabilityRequest[],
  workspace: WorkspaceCapabilityState,
): void {
  const workspaceRequested = requests.some(
    request =>
      request.capabilityId === 'workspace_read' || request.capabilityId === 'workspace_write',
  );
  if (workspaceRequested === (workspace.status === 'not_requested')) {
    throw new RuntimeModeContractError('workspace_material_invalid');
  }
}

function requiredString(
  record: object,
  key: string,
  reason: ConstructorParameters<typeof RuntimeModeContractError>[0],
): string {
  const value = ownValue(record, key);
  if (typeof value !== 'string' || !value.trim()) {
    throw new RuntimeModeContractError(reason);
  }
  return value.trim();
}

const BUDGET_KEYS = [
  'contextTokenBudget',
  'costBudget',
  'workerBudget',
  'retryBudget',
  'loopBudget',
  'parallelismBudget',
] as const satisfies readonly (keyof RuntimeModeBudgetSnapshot)[];

function narrowedBudgetFrom(
  value: unknown,
  maximum: RuntimeModeBudgetSnapshot,
): RuntimeModeBudgetSnapshot {
  if (value === undefined) return { ...maximum };
  if (!isPlainRecord(value) || !hasOnlyKeys(value, BUDGET_KEYS)) {
    throw new RuntimeModeContractError('budget_material_invalid');
  }
  const narrowed = { ...maximum };
  for (const key of BUDGET_KEYS) {
    const candidate = ownValue(value, key);
    if (candidate === undefined) continue;
    if (!Number.isSafeInteger(candidate) || (candidate as number) < 0) {
      throw new RuntimeModeContractError('budget_material_invalid');
    }
    if ((candidate as number) > maximum[key]) {
      throw new RuntimeModeContractError('budget_widening_denied');
    }
    narrowed[key] = candidate as number;
  }
  if (narrowed.parallelismBudget > Math.max(1, narrowed.workerBudget)) {
    if (ownValue(value, 'parallelismBudget') !== undefined) {
      throw new RuntimeModeContractError('budget_material_invalid');
    }
    narrowed.parallelismBudget = Math.max(1, narrowed.workerBudget);
  }
  return narrowed;
}

function capabilityDecisionFor(input: {
  readonly requests: readonly RuntimeCapabilityRequest[];
  readonly workspace: WorkspaceCapabilityState;
}): RuntimeCapabilityDecisionSnapshot {
  const allowed: RuntimeCapabilityId[] = [];
  const degraded: RuntimeCapabilityId[] = [];
  const denied: RuntimeCapabilityId[] = [];
  const requiredActions = new Set<string>();
  let stopCondition: RuntimeCapabilityDecisionSnapshot['stopCondition'];

  for (const request of input.requests) {
    if (request.capabilityId === 'external_action') {
      denied.push(request.capabilityId);
      requiredActions.add('owner_approval_required');
      stopCondition = 'before_external_edge';
      continue;
    }
    if (request.capabilityId === 'workspace_read') {
      if (
        input.workspace.status === 'read_authorized' ||
        input.workspace.status === 'write_authorized'
      ) {
        allowed.push(request.capabilityId);
      } else {
        degraded.push(request.capabilityId);
        requiredActions.add('workspace_read_authority_required');
        stopCondition ??= 'before_workspace_read';
      }
      continue;
    }
    if (request.capabilityId === 'workspace_write') {
      if (input.workspace.status === 'write_authorized') {
        allowed.push(request.capabilityId);
      } else {
        degraded.push(request.capabilityId);
        requiredActions.add('workspace_write_authority_required');
        stopCondition = 'before_workspace_write';
      }
      continue;
    }
    degraded.push(request.capabilityId);
    requiredActions.add(`${request.capabilityId}_owner_authority_required`);
  }

  const requiredDenied = input.requests.some(
    request => request.requirement === 'required' && denied.includes(request.capabilityId),
  );
  return {
    decision: requiredDenied
      ? 'block'
      : denied.length > 0
        ? 'require_approval'
        : degraded.length > 0
          ? 'allow_degraded'
          : 'allow',
    allowedCapabilityIds: allowed,
    degradedCapabilityIds: degraded,
    deniedCapabilityIds: denied,
    requiredActions: [...requiredActions],
    ...(stopCondition ? { stopCondition } : {}),
    zeroGrant: true,
  };
}

export function cloneEnvelope(
  envelope: EffectiveHarnessExecutionEnvelope,
): EffectiveHarnessExecutionEnvelope {
  const execution = Object.freeze({
    ...envelope.execution,
    capabilityRequests: Object.freeze(
      envelope.execution.capabilityRequests.map(request =>
        Object.freeze({
          ...request,
          evidenceRefs: Object.freeze([...request.evidenceRefs]),
        }),
      ),
    ),
    budget: Object.freeze({ ...envelope.execution.budget }),
  });
  const capabilityDecision = Object.freeze({
    ...envelope.capabilityDecision,
    allowedCapabilityIds: Object.freeze([...envelope.capabilityDecision.allowedCapabilityIds]),
    degradedCapabilityIds: Object.freeze([...envelope.capabilityDecision.degradedCapabilityIds]),
    deniedCapabilityIds: Object.freeze([...envelope.capabilityDecision.deniedCapabilityIds]),
    requiredActions: Object.freeze([...envelope.capabilityDecision.requiredActions]),
  });
  return Object.freeze({
    execution,
    workstreams: Object.freeze([...envelope.workstreams]),
    enforcementPosture: envelope.enforcementPosture,
    workspace: Object.freeze({ ...envelope.workspace }),
    capabilityDecision,
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  });
}
