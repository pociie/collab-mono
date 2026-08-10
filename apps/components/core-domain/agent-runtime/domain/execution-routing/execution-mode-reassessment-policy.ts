import {
  runtimeOpaqueReferenceFrom,
  runtimeOpaqueReferenceNamespaceOf,
  type RuntimeOpaqueReference,
} from '../reference/runtime-opaque-reference.js';
import type { RoutingExecutionMode } from './routing-vocabulary.js';

const MAX_SESSION_REVISION = 2_147_483_647;

export const EXECUTION_MODE_REASSESSMENT_MODES = Object.freeze([
  'communication',
  'investigation',
  'single_task',
  'loop',
  'orchestration',
  'session_control',
] as const satisfies readonly RoutingExecutionMode[]);

export type ExecutionModeReassessmentMode = (typeof EXECUTION_MODE_REASSESSMENT_MODES)[number];

export const EXECUTION_MODE_REASSESSMENT_PRIMARY_LADDER = Object.freeze([
  'communication',
  'investigation',
  'single_task',
  'loop',
  'orchestration',
] as const satisfies readonly ExecutionModeReassessmentMode[]);

export type ExecutionModeReassessmentPrimaryMode =
  (typeof EXECUTION_MODE_REASSESSMENT_PRIMARY_LADDER)[number];

export const EXECUTION_MODE_REASSESSMENT_CHECKPOINT_KINDS = Object.freeze([
  'initial_selection',
  'active_reassessment',
  'session_control',
] as const);

export type ExecutionModeReassessmentCheckpointKind =
  (typeof EXECUTION_MODE_REASSESSMENT_CHECKPOINT_KINDS)[number];

export const EXECUTION_MODE_REASSESSMENT_REQUESTED_ACTIONS = Object.freeze([
  'select_initial',
  'reassess',
  'enter_session_control',
  'resume',
  'retry',
] as const);

export type ExecutionModeReassessmentRequestedAction =
  (typeof EXECUTION_MODE_REASSESSMENT_REQUESTED_ACTIONS)[number];

export const EXECUTION_MODE_REASSESSMENT_SESSION_CONTROL_TRIGGERS = Object.freeze([
  'pause_requested',
  'handoff_boundary',
  'context_recovery',
  'runtime_recovery',
] as const);

export type ExecutionModeReassessmentSessionControlTrigger =
  (typeof EXECUTION_MODE_REASSESSMENT_SESSION_CONTROL_TRIGGERS)[number];

export const EXECUTION_MODE_REASSESSMENT_SESSION_LIFECYCLES = Object.freeze([
  'nonterminal_resumable',
  'nonterminal_not_resumable',
  'terminal',
  'unknown',
] as const);

export type ExecutionModeReassessmentSessionLifecycle =
  (typeof EXECUTION_MODE_REASSESSMENT_SESSION_LIFECYCLES)[number];

export const EXECUTION_MODE_REASSESSMENT_CONTEXT_STATUSES = Object.freeze([
  'sufficient',
  'insufficient',
  'unknown',
] as const);

export type ExecutionModeReassessmentContextStatus =
  (typeof EXECUTION_MODE_REASSESSMENT_CONTEXT_STATUSES)[number];

export const EXECUTION_MODE_REASSESSMENT_CAPABILITY_STATUSES = Object.freeze([
  'sufficient',
  'insufficient',
  'unknown',
] as const);

export type ExecutionModeReassessmentCapabilityStatus =
  (typeof EXECUTION_MODE_REASSESSMENT_CAPABILITY_STATUSES)[number];

export const EXECUTION_MODE_REASSESSMENT_BUDGET_STATUSES = Object.freeze([
  'sufficient',
  'insufficient',
  'unknown',
] as const);

export type ExecutionModeReassessmentBudgetStatus =
  (typeof EXECUTION_MODE_REASSESSMENT_BUDGET_STATUSES)[number];

export const EXECUTION_MODE_REASSESSMENT_HARD_SAFETY_STATUSES = Object.freeze([
  'satisfied',
  'blocked',
  'unknown',
] as const);

export type ExecutionModeReassessmentHardSafetyStatus =
  (typeof EXECUTION_MODE_REASSESSMENT_HARD_SAFETY_STATUSES)[number];

export const EXECUTION_MODE_REASSESSMENT_OWNER_STATUSES = Object.freeze([
  'authorized',
  'denied',
  'unknown',
] as const);

export type ExecutionModeReassessmentOwnerStatus =
  (typeof EXECUTION_MODE_REASSESSMENT_OWNER_STATUSES)[number];

export const EXECUTION_MODE_REASSESSMENT_DECISION_STATUSES = Object.freeze([
  'recommended',
  'unresolved',
  'blocked',
] as const);

export type ExecutionModeReassessmentDecisionStatus =
  (typeof EXECUTION_MODE_REASSESSMENT_DECISION_STATUSES)[number];

export const EXECUTION_MODE_REASSESSMENT_DECISION_ACTIONS = Object.freeze([
  'select_initial',
  'stay',
  'promote_adjacent',
  'enter_session_control',
  'resume_suspended',
  'none',
] as const);

export type ExecutionModeReassessmentDecisionAction =
  (typeof EXECUTION_MODE_REASSESSMENT_DECISION_ACTIONS)[number];

export const EXECUTION_MODE_REASSESSMENT_POLICY_CODES = Object.freeze([
  'initial_primary_mode_recommended',
  'active_primary_mode_stay',
  'active_primary_mode_adjacent_promotion',
  'active_primary_mode_target_bounded_to_adjacent',
  'active_demotion_held_at_current',
  'session_control_entry_recommended',
  'session_control_resume_recommended',
  'input_material_unresolved',
  'checkpoint_kind_unresolved',
  'requested_action_unresolved',
  'requested_mode_unresolved',
  'current_mode_unresolved',
  'evidence_unresolved',
  'session_reference_unresolved',
  'session_revision_missing',
  'session_revision_stale',
  'session_control_trigger_unresolved',
  'session_lifecycle_unresolved',
  'session_not_resumable',
  'suspended_primary_mode_unresolved',
  'retry_is_not_resume',
  'hard_safety_material_unresolved',
  'hard_safety_blocked',
  'owner_material_unresolved',
  'owner_denied',
  'capability_material_unresolved',
  'capability_insufficient',
  'budget_material_unresolved',
  'budget_insufficient',
  'context_material_unresolved',
  'context_insufficient',
] as const);

export type ExecutionModeReassessmentPolicyCode =
  (typeof EXECUTION_MODE_REASSESSMENT_POLICY_CODES)[number];

export interface ExecutionModeReassessmentInput {
  readonly checkpointKind: ExecutionModeReassessmentCheckpointKind;
  readonly requestedAction: ExecutionModeReassessmentRequestedAction;
  readonly currentMode?: ExecutionModeReassessmentMode;
  readonly requestedMode?: ExecutionModeReassessmentMode;
  readonly suspendedPrimaryMode?: ExecutionModeReassessmentPrimaryMode;
  readonly sessionControlTrigger?: ExecutionModeReassessmentSessionControlTrigger;
  readonly sessionLifecycle?: ExecutionModeReassessmentSessionLifecycle;
  readonly sessionRef?: RuntimeOpaqueReference;
  readonly currentSessionRevision?: number;
  readonly expectedSessionRevision?: number;
  readonly contextStatus: ExecutionModeReassessmentContextStatus;
  readonly capabilityStatus: ExecutionModeReassessmentCapabilityStatus;
  readonly budgetStatus: ExecutionModeReassessmentBudgetStatus;
  readonly hardSafetyStatus: ExecutionModeReassessmentHardSafetyStatus;
  readonly ownerStatus: ExecutionModeReassessmentOwnerStatus;
  readonly evidenceRefs: readonly RuntimeOpaqueReference[];
}

export interface ExecutionModeReassessmentDecisionSnapshot {
  readonly status: ExecutionModeReassessmentDecisionStatus;
  readonly checkpointKind?: ExecutionModeReassessmentCheckpointKind;
  readonly requestedAction?: ExecutionModeReassessmentRequestedAction;
  readonly currentMode?: ExecutionModeReassessmentMode;
  readonly requestedMode?: ExecutionModeReassessmentMode;
  readonly recommendedMode?: ExecutionModeReassessmentMode;
  readonly decisionAction: ExecutionModeReassessmentDecisionAction;
  readonly policyCode: ExecutionModeReassessmentPolicyCode;
  readonly sessionRef?: RuntimeOpaqueReference;
  readonly sessionRevision?: number;
  readonly evidenceRefs: readonly RuntimeOpaqueReference[];
  readonly authorityEffect: 'none';
  readonly runtimeEffect: 'none';
}

type DecisionFacts = Omit<
  ExecutionModeReassessmentDecisionSnapshot,
  'authorityEffect' | 'runtimeEffect'
>;

interface NormalizedInput {
  readonly checkpointKind: ExecutionModeReassessmentCheckpointKind;
  readonly requestedAction: ExecutionModeReassessmentRequestedAction;
  readonly currentMode?: ExecutionModeReassessmentMode;
  readonly requestedMode?: ExecutionModeReassessmentMode;
  readonly suspendedPrimaryMode?: ExecutionModeReassessmentPrimaryMode;
  readonly sessionControlTrigger?: ExecutionModeReassessmentSessionControlTrigger;
  readonly sessionLifecycle?: ExecutionModeReassessmentSessionLifecycle;
  readonly sessionRef?: RuntimeOpaqueReference;
  readonly currentSessionRevision?: number;
  readonly expectedSessionRevision?: number;
  readonly contextStatus?: ExecutionModeReassessmentContextStatus;
  readonly capabilityStatus?: ExecutionModeReassessmentCapabilityStatus;
  readonly budgetStatus?: ExecutionModeReassessmentBudgetStatus;
  readonly hardSafetyStatus?: ExecutionModeReassessmentHardSafetyStatus;
  readonly ownerStatus?: ExecutionModeReassessmentOwnerStatus;
  readonly evidenceRefs: readonly RuntimeOpaqueReference[];
}

const INPUT_KEYS = Object.freeze([
  'checkpointKind',
  'requestedAction',
  'currentMode',
  'requestedMode',
  'suspendedPrimaryMode',
  'sessionControlTrigger',
  'sessionLifecycle',
  'sessionRef',
  'currentSessionRevision',
  'expectedSessionRevision',
  'contextStatus',
  'capabilityStatus',
  'budgetStatus',
  'hardSafetyStatus',
  'ownerStatus',
  'evidenceRefs',
] as const);

type InputKey = (typeof INPUT_KEYS)[number];

const COMMON_INPUT_KEYS = Object.freeze([
  'checkpointKind',
  'requestedAction',
  'contextStatus',
  'capabilityStatus',
  'budgetStatus',
  'hardSafetyStatus',
  'ownerStatus',
  'evidenceRefs',
] as const satisfies readonly InputKey[]);

const INITIAL_SELECTION_INPUT_KEYS = Object.freeze([
  'requestedMode',
] as const satisfies readonly InputKey[]);

const ACTIVE_REASSESSMENT_INPUT_KEYS = Object.freeze([
  'currentMode',
  'requestedMode',
  'sessionRef',
  'currentSessionRevision',
  'expectedSessionRevision',
] as const satisfies readonly InputKey[]);

const SESSION_CONTROL_ENTRY_INPUT_KEYS = Object.freeze([
  ...ACTIVE_REASSESSMENT_INPUT_KEYS,
  'sessionControlTrigger',
] as const satisfies readonly InputKey[]);

const SESSION_CONTROL_RESUME_INPUT_KEYS = Object.freeze([
  'currentMode',
  'suspendedPrimaryMode',
  'sessionLifecycle',
  'sessionRef',
  'currentSessionRevision',
  'expectedSessionRevision',
] as const satisfies readonly InputKey[]);

export class ExecutionModeReassessmentDecision {
  private constructor(private readonly value: ExecutionModeReassessmentDecisionSnapshot) {
    Object.freeze(this);
  }

  static assess(input: unknown): ExecutionModeReassessmentDecision {
    return new ExecutionModeReassessmentDecision(decisionSnapshotFrom(input));
  }

  snapshot(): ExecutionModeReassessmentDecisionSnapshot {
    return immutableSnapshot(this.value);
  }
}

export function assessExecutionModeReassessment(input: unknown): ExecutionModeReassessmentDecision {
  return ExecutionModeReassessmentDecision.assess(input);
}

function decisionSnapshotFrom(input: unknown): ExecutionModeReassessmentDecisionSnapshot {
  const material = inputRecord(input);
  if (!material) return inputMaterialUnresolvedDecision();

  const checkpointKind = closedValue(
    material.checkpointKind,
    EXECUTION_MODE_REASSESSMENT_CHECKPOINT_KINDS,
  );
  if (!checkpointKind) return unresolvedFromMaterial(material, 'checkpoint_kind_unresolved');

  const requestedAction = closedValue(
    material.requestedAction,
    EXECUTION_MODE_REASSESSMENT_REQUESTED_ACTIONS,
  );
  if (!requestedAction) {
    return unresolvedFromMaterial(material, 'requested_action_unresolved', { checkpointKind });
  }

  if (!hasOnlyApplicableInputFields(material, checkpointKind, requestedAction)) {
    return inputMaterialUnresolvedDecision();
  }

  const evidenceRefs = evidenceReferencesFrom(material.evidenceRefs);
  if (!evidenceRefs || evidenceRefs.length === 0) {
    return decision({
      status: 'unresolved',
      checkpointKind,
      requestedAction,
      decisionAction: 'none',
      policyCode: 'evidence_unresolved',
      evidenceRefs: [],
    });
  }

  const normalized = normalizedInputFrom(material, checkpointKind, requestedAction, evidenceRefs);
  const shapeDecision = shapeDecisionFrom(normalized);
  if (shapeDecision) return shapeDecision;

  const constraintDecision = constraintDecisionFrom(normalized);
  if (constraintDecision) return constraintDecision;

  return recommendationFrom(normalized);
}

function shapeDecisionFrom(
  input: NormalizedInput,
): ExecutionModeReassessmentDecisionSnapshot | undefined {
  if (input.checkpointKind === 'initial_selection') {
    if (input.requestedAction !== 'select_initial') {
      return unresolved(input, 'requested_action_unresolved');
    }
    if (!isPrimaryMode(input.requestedMode)) {
      return unresolved(input, 'requested_mode_unresolved');
    }
    return undefined;
  }

  if (input.checkpointKind === 'active_reassessment') {
    if (input.requestedAction !== 'reassess' && input.requestedAction !== 'enter_session_control') {
      return unresolved(input, 'requested_action_unresolved');
    }
    if (!isPrimaryMode(input.currentMode)) return unresolved(input, 'current_mode_unresolved');
    const revisionDecision = activeRevisionDecisionFrom(input);
    if (revisionDecision) return revisionDecision;

    if (input.requestedAction === 'enter_session_control') {
      if (input.requestedMode !== 'session_control') {
        return unresolved(input, 'requested_mode_unresolved');
      }
      if (!input.sessionControlTrigger) {
        return unresolved(input, 'session_control_trigger_unresolved');
      }
      return undefined;
    }

    if (!isPrimaryMode(input.requestedMode)) {
      return unresolved(input, 'requested_mode_unresolved');
    }
    return undefined;
  }

  if (input.requestedAction !== 'resume' && input.requestedAction !== 'retry') {
    return unresolved(input, 'requested_action_unresolved');
  }
  if (input.currentMode !== 'session_control') {
    return unresolved(input, 'current_mode_unresolved');
  }
  if (input.requestedAction === 'retry') return unresolved(input, 'retry_is_not_resume');
  if (!input.sessionLifecycle || input.sessionLifecycle === 'unknown') {
    return unresolved(input, 'session_lifecycle_unresolved');
  }
  if (input.sessionLifecycle !== 'nonterminal_resumable') {
    return blocked(input, 'session_not_resumable');
  }
  if (!isPrimaryMode(input.suspendedPrimaryMode)) {
    return unresolved(input, 'suspended_primary_mode_unresolved');
  }
  return activeRevisionDecisionFrom(input);
}

function activeRevisionDecisionFrom(
  input: NormalizedInput,
): ExecutionModeReassessmentDecisionSnapshot | undefined {
  if (!input.sessionRef) return unresolved(input, 'session_reference_unresolved');
  if (input.currentSessionRevision === undefined || input.expectedSessionRevision === undefined) {
    return unresolved(input, 'session_revision_missing');
  }
  if (input.currentSessionRevision !== input.expectedSessionRevision) {
    return unresolved(input, 'session_revision_stale');
  }
  return undefined;
}

function constraintDecisionFrom(
  input: NormalizedInput,
): ExecutionModeReassessmentDecisionSnapshot | undefined {
  if (!input.hardSafetyStatus || input.hardSafetyStatus === 'unknown') {
    return unresolved(input, 'hard_safety_material_unresolved');
  }
  if (input.hardSafetyStatus === 'blocked') return blocked(input, 'hard_safety_blocked');

  if (!input.ownerStatus || input.ownerStatus === 'unknown') {
    return unresolved(input, 'owner_material_unresolved');
  }
  if (input.ownerStatus === 'denied') return blocked(input, 'owner_denied');

  if (!input.capabilityStatus || input.capabilityStatus === 'unknown') {
    return unresolved(input, 'capability_material_unresolved');
  }
  if (input.capabilityStatus === 'insufficient') {
    return blocked(input, 'capability_insufficient');
  }

  if (!input.budgetStatus || input.budgetStatus === 'unknown') {
    return unresolved(input, 'budget_material_unresolved');
  }
  if (input.budgetStatus === 'insufficient') return blocked(input, 'budget_insufficient');

  if (!input.contextStatus || input.contextStatus === 'unknown') {
    return unresolved(input, 'context_material_unresolved');
  }
  if (input.contextStatus === 'insufficient') return unresolved(input, 'context_insufficient');
  return undefined;
}

function recommendationFrom(input: NormalizedInput): ExecutionModeReassessmentDecisionSnapshot {
  if (input.checkpointKind === 'initial_selection') {
    return recommended(
      input,
      input.requestedMode!,
      'select_initial',
      'initial_primary_mode_recommended',
    );
  }

  if (input.requestedAction === 'enter_session_control') {
    return recommended(
      input,
      'session_control',
      'enter_session_control',
      'session_control_entry_recommended',
    );
  }

  if (input.checkpointKind === 'session_control') {
    return recommended(
      input,
      input.suspendedPrimaryMode!,
      'resume_suspended',
      'session_control_resume_recommended',
    );
  }

  if (!isPrimaryMode(input.currentMode)) return unresolved(input, 'current_mode_unresolved');
  if (!isPrimaryMode(input.requestedMode)) return unresolved(input, 'requested_mode_unresolved');

  const currentRank = primaryRank(input.currentMode);
  const requestedRank = primaryRank(input.requestedMode);
  if (requestedRank <= currentRank) {
    return recommended(
      input,
      input.currentMode!,
      'stay',
      requestedRank < currentRank ? 'active_demotion_held_at_current' : 'active_primary_mode_stay',
    );
  }

  const recommendedMode = EXECUTION_MODE_REASSESSMENT_PRIMARY_LADDER[currentRank + 1]!;
  return recommended(
    input,
    recommendedMode,
    'promote_adjacent',
    requestedRank === currentRank + 1
      ? 'active_primary_mode_adjacent_promotion'
      : 'active_primary_mode_target_bounded_to_adjacent',
  );
}

function recommended(
  input: NormalizedInput,
  recommendedMode: ExecutionModeReassessmentMode,
  decisionAction: Exclude<ExecutionModeReassessmentDecisionAction, 'none'>,
  policyCode: ExecutionModeReassessmentPolicyCode,
): ExecutionModeReassessmentDecisionSnapshot {
  return decision({
    ...normalizedDecisionFacts(input),
    status: 'recommended',
    recommendedMode,
    decisionAction,
    policyCode,
  });
}

function unresolved(
  input: NormalizedInput,
  policyCode: ExecutionModeReassessmentPolicyCode,
): ExecutionModeReassessmentDecisionSnapshot {
  return decision({
    ...normalizedDecisionFacts(input),
    status: 'unresolved',
    decisionAction: 'none',
    policyCode,
  });
}

function blocked(
  input: NormalizedInput,
  policyCode: ExecutionModeReassessmentPolicyCode,
): ExecutionModeReassessmentDecisionSnapshot {
  return decision({
    ...normalizedDecisionFacts(input),
    status: 'blocked',
    decisionAction: 'none',
    policyCode,
  });
}

function normalizedDecisionFacts(
  input: NormalizedInput,
): Omit<DecisionFacts, 'status' | 'decisionAction' | 'policyCode'> {
  return {
    checkpointKind: input.checkpointKind,
    requestedAction: input.requestedAction,
    ...(input.currentMode ? { currentMode: input.currentMode } : {}),
    ...(input.requestedMode ? { requestedMode: input.requestedMode } : {}),
    ...(input.sessionRef ? { sessionRef: input.sessionRef } : {}),
    ...(input.currentSessionRevision !== undefined
      ? { sessionRevision: input.currentSessionRevision }
      : {}),
    evidenceRefs: input.evidenceRefs,
  };
}

function decision(facts: DecisionFacts): ExecutionModeReassessmentDecisionSnapshot {
  return immutableSnapshot({ ...facts, authorityEffect: 'none', runtimeEffect: 'none' });
}

function inputMaterialUnresolvedDecision(): ExecutionModeReassessmentDecisionSnapshot {
  return decision({
    status: 'unresolved',
    decisionAction: 'none',
    policyCode: 'input_material_unresolved',
    evidenceRefs: [],
  });
}

function unresolvedFromMaterial(
  material: Record<string, unknown>,
  policyCode: ExecutionModeReassessmentPolicyCode,
  facts: Partial<Pick<DecisionFacts, 'checkpointKind' | 'requestedAction'>> = {},
): ExecutionModeReassessmentDecisionSnapshot {
  const evidenceRefs = evidenceReferencesFrom(material.evidenceRefs) ?? [];
  return decision({
    ...facts,
    status: 'unresolved',
    decisionAction: 'none',
    policyCode,
    evidenceRefs,
  });
}

function normalizedInputFrom(
  material: Record<string, unknown>,
  checkpointKind: ExecutionModeReassessmentCheckpointKind,
  requestedAction: ExecutionModeReassessmentRequestedAction,
  evidenceRefs: readonly RuntimeOpaqueReference[],
): NormalizedInput {
  return {
    checkpointKind,
    requestedAction,
    currentMode: closedValue(material.currentMode, EXECUTION_MODE_REASSESSMENT_MODES),
    requestedMode: closedValue(material.requestedMode, EXECUTION_MODE_REASSESSMENT_MODES),
    suspendedPrimaryMode: closedValue(
      material.suspendedPrimaryMode,
      EXECUTION_MODE_REASSESSMENT_PRIMARY_LADDER,
    ),
    sessionControlTrigger: closedValue(
      material.sessionControlTrigger,
      EXECUTION_MODE_REASSESSMENT_SESSION_CONTROL_TRIGGERS,
    ),
    sessionLifecycle: closedValue(
      material.sessionLifecycle,
      EXECUTION_MODE_REASSESSMENT_SESSION_LIFECYCLES,
    ),
    sessionRef: sessionReferenceFrom(material.sessionRef),
    currentSessionRevision: revisionFrom(material.currentSessionRevision),
    expectedSessionRevision: revisionFrom(material.expectedSessionRevision),
    contextStatus: closedValue(
      material.contextStatus,
      EXECUTION_MODE_REASSESSMENT_CONTEXT_STATUSES,
    ),
    capabilityStatus: closedValue(
      material.capabilityStatus,
      EXECUTION_MODE_REASSESSMENT_CAPABILITY_STATUSES,
    ),
    budgetStatus: closedValue(material.budgetStatus, EXECUTION_MODE_REASSESSMENT_BUDGET_STATUSES),
    hardSafetyStatus: closedValue(
      material.hardSafetyStatus,
      EXECUTION_MODE_REASSESSMENT_HARD_SAFETY_STATUSES,
    ),
    ownerStatus: closedValue(material.ownerStatus, EXECUTION_MODE_REASSESSMENT_OWNER_STATUSES),
    evidenceRefs,
  };
}

function inputRecord(input: unknown): Record<string, unknown> | undefined {
  try {
    if (!isPlainRecord(input)) return undefined;

    const material = Object.create(null) as Record<string, unknown>;
    for (const key of Reflect.ownKeys(input)) {
      if (typeof key !== 'string' || !INPUT_KEYS.some(allowed => allowed === key)) {
        return undefined;
      }

      const descriptor = Object.getOwnPropertyDescriptor(input, key);
      if (!descriptor?.enumerable || !('value' in descriptor)) return undefined;
      material[key] = descriptor.value;
    }
    return material;
  } catch {
    return undefined;
  }
}

function hasOnlyApplicableInputFields(
  material: Record<string, unknown>,
  checkpointKind: ExecutionModeReassessmentCheckpointKind,
  requestedAction: ExecutionModeReassessmentRequestedAction,
): boolean {
  const actionKeys = actionSpecificInputKeysFrom(checkpointKind, requestedAction);
  if (!actionKeys) return false;

  return Reflect.ownKeys(material).every(
    key =>
      typeof key === 'string' &&
      (COMMON_INPUT_KEYS.some(allowed => allowed === key) ||
        actionKeys.some(allowed => allowed === key)),
  );
}

function actionSpecificInputKeysFrom(
  checkpointKind: ExecutionModeReassessmentCheckpointKind,
  requestedAction: ExecutionModeReassessmentRequestedAction,
): readonly InputKey[] | undefined {
  if (checkpointKind === 'initial_selection' && requestedAction === 'select_initial') {
    return INITIAL_SELECTION_INPUT_KEYS;
  }
  if (checkpointKind === 'active_reassessment' && requestedAction === 'reassess') {
    return ACTIVE_REASSESSMENT_INPUT_KEYS;
  }
  if (checkpointKind === 'active_reassessment' && requestedAction === 'enter_session_control') {
    return SESSION_CONTROL_ENTRY_INPUT_KEYS;
  }
  if (
    checkpointKind === 'session_control' &&
    (requestedAction === 'resume' || requestedAction === 'retry')
  ) {
    return SESSION_CONTROL_RESUME_INPUT_KEYS;
  }
  return undefined;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function closedValue<const T extends readonly string[]>(
  value: unknown,
  values: T,
): T[number] | undefined {
  return typeof value === 'string' && values.some(candidate => candidate === value)
    ? (value as T[number])
    : undefined;
}

function evidenceReferencesFrom(value: unknown): readonly RuntimeOpaqueReference[] | undefined {
  try {
    if (!Array.isArray(value)) return undefined;

    const lengthDescriptor = Object.getOwnPropertyDescriptor(value, 'length');
    if (!lengthDescriptor || !Object.hasOwn(lengthDescriptor, 'value')) return undefined;

    const length = lengthDescriptor.value;
    if (typeof length !== 'number' || !Number.isSafeInteger(length) || length < 0 || length > 64) {
      return undefined;
    }

    const ownKeys = Reflect.ownKeys(value);
    const expectedKeys = new Set<string>(['length']);
    for (let index = 0; index < length; index += 1) {
      expectedKeys.add(String(index));
    }
    if (
      ownKeys.length !== expectedKeys.size ||
      ownKeys.some(key => typeof key !== 'string' || !expectedKeys.has(key))
    ) {
      return undefined;
    }

    const references: RuntimeOpaqueReference[] = [];
    for (let index = 0; index < length; index += 1) {
      const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
      if (!descriptor || !Object.hasOwn(descriptor, 'value')) return undefined;

      const reference = runtimeOpaqueReferenceFrom(descriptor.value);
      if (runtimeOpaqueReferenceNamespaceOf(reference) !== 'evidence') return undefined;
      references.push(reference);
    }

    return Object.freeze([...new Set(references)].sort());
  } catch {
    return undefined;
  }
}

function sessionReferenceFrom(value: unknown): RuntimeOpaqueReference | undefined {
  try {
    const reference = runtimeOpaqueReferenceFrom(value);
    return runtimeOpaqueReferenceNamespaceOf(reference) === 'session' ? reference : undefined;
  } catch {
    return undefined;
  }
}

function revisionFrom(value: unknown): number | undefined {
  return Number.isSafeInteger(value) && Number(value) >= 0 && Number(value) <= MAX_SESSION_REVISION
    ? Number(value)
    : undefined;
}

function isPrimaryMode(
  mode: ExecutionModeReassessmentMode | undefined,
): mode is ExecutionModeReassessmentPrimaryMode {
  return EXECUTION_MODE_REASSESSMENT_PRIMARY_LADDER.some(candidate => candidate === mode);
}

function primaryRank(mode: ExecutionModeReassessmentPrimaryMode): number {
  return EXECUTION_MODE_REASSESSMENT_PRIMARY_LADDER.indexOf(mode);
}

function immutableSnapshot(
  value: ExecutionModeReassessmentDecisionSnapshot,
): ExecutionModeReassessmentDecisionSnapshot {
  return Object.freeze({
    ...value,
    evidenceRefs: Object.freeze([...value.evidenceRefs]),
  });
}
