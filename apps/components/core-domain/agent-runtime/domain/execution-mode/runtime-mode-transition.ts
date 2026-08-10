import {
  harnessExecutionModeFrom,
  type HarnessExecutionMode,
  RuntimeModeContractError,
} from './harness-execution-mode.js';
import {
  RUNTIME_MODE_POLICY_VERSION,
  type RuntimeCapabilityDecisionSnapshot,
  type RuntimeModeBudgetSnapshot,
  RuntimeModePolicyCatalog,
  type RuntimeModePolicyVersion,
  validateRuntimeCapabilityDecision,
} from './runtime-mode-policy.js';

export type RuntimeModeTransitionReason =
  | 'explicit_user_request'
  | 'trusted_session_request'
  | 'automatic_unprivileged'
  | 'loop_execution_required'
  | 'orchestration_required'
  | 'degraded_fallback';

export type RuntimeModeSessionState = 'active' | 'cancelled' | 'expired' | 'closed';

export interface RuntimeModeTransitionChecksSnapshot {
  readonly contextReevaluated: boolean;
  readonly capabilityReevaluated: boolean;
  readonly budgetReevaluated: boolean;
  readonly cancellationChecked: boolean;
  readonly freshWorkerCostBudget: boolean;
}

export interface RuntimeModeTransitionInput {
  readonly priorMode: unknown;
  readonly requestedMode: unknown;
  readonly reason: unknown;
  readonly policyVersion: unknown;
  readonly sessionState: unknown;
  readonly capabilityRequests: unknown;
  readonly workspace: unknown;
  readonly capabilityDecision: unknown;
  readonly budget: unknown;
  readonly checks: unknown;
  readonly evidenceRefs: unknown;
}

export type RuntimeModeTransitionStopReason =
  | 'session_not_active'
  | 'transition_not_allowed_by_catalog'
  | 'automatic_transition_requests_privileged_capability'
  | 'loop_transition_requires_reevaluation'
  | 'orchestration_transition_requires_explicit_reason'
  | 'orchestration_transition_requires_fresh_worker_cost_budget'
  | 'capability_decision_blocks_transition';

export interface RuntimeModeTransitionDecisionSnapshot {
  readonly priorMode: HarnessExecutionMode;
  readonly requestedMode: HarnessExecutionMode;
  readonly effectiveMode: HarnessExecutionMode;
  readonly decision: 'allow' | 'block';
  readonly reason: RuntimeModeTransitionReason;
  readonly policyVersion: RuntimeModePolicyVersion;
  readonly sessionState: RuntimeModeSessionState;
  readonly capabilityDecision: RuntimeCapabilityDecisionSnapshot;
  readonly budget: RuntimeModeBudgetSnapshot;
  readonly checks: RuntimeModeTransitionChecksSnapshot;
  readonly evidenceRefs: readonly string[];
  readonly stopReason?: RuntimeModeTransitionStopReason;
  readonly zeroGrant: true;
  readonly hardSafety: 'preserved';
  readonly finalEdgeEnforcement: 'required';
}

const TRANSITION_REASONS: readonly RuntimeModeTransitionReason[] = [
  'explicit_user_request',
  'trusted_session_request',
  'automatic_unprivileged',
  'loop_execution_required',
  'orchestration_required',
  'degraded_fallback',
];

const SESSION_STATES: readonly RuntimeModeSessionState[] = [
  'active',
  'cancelled',
  'expired',
  'closed',
];

const CHECK_KEYS = [
  'contextReevaluated',
  'capabilityReevaluated',
  'budgetReevaluated',
  'cancellationChecked',
  'freshWorkerCostBudget',
] as const satisfies readonly (keyof RuntimeModeTransitionChecksSnapshot)[];

const BUDGET_KEYS = [
  'contextTokenBudget',
  'costBudget',
  'workerBudget',
  'retryBudget',
  'loopBudget',
  'parallelismBudget',
] as const satisfies readonly (keyof RuntimeModeBudgetSnapshot)[];

export const RUNTIME_MODE_TRANSITION_TARGETS: Readonly<
  Record<HarnessExecutionMode, readonly HarnessExecutionMode[]>
> = Object.freeze({
  communication: Object.freeze(['communication', 'investigation', 'single_task'] as const),
  investigation: Object.freeze([
    'investigation',
    'single_task',
    'loop',
    'orchestration',
    'session_control',
  ] as const),
  single_task: Object.freeze(['single_task', 'loop', 'orchestration', 'session_control'] as const),
  loop: Object.freeze(['loop', 'orchestration', 'session_control'] as const),
  orchestration: Object.freeze(['orchestration', 'session_control'] as const),
  session_control: Object.freeze([
    'investigation',
    'single_task',
    'loop',
    'orchestration',
    'session_control',
  ] as const),
});

export class RuntimeModeTransitionPolicy {
  evaluate(input: RuntimeModeTransitionInput): RuntimeModeTransitionDecisionSnapshot {
    const priorMode = harnessExecutionModeFrom(input.priorMode);
    const requestedMode = harnessExecutionModeFrom(input.requestedMode);
    const reason = transitionReasonFrom(input.reason);
    const policyVersion = policyVersionFrom(input.policyVersion);
    const sessionState = sessionStateFrom(input.sessionState);
    const capabilityDecision = validateRuntimeCapabilityDecision({
      mode: requestedMode,
      capabilityRequests: input.capabilityRequests,
      workspace: input.workspace,
      decision: input.capabilityDecision,
    });
    const budget = budgetFrom(input.budget, priorMode, requestedMode);
    const checks = checksFrom(input.checks);
    const evidenceRefs = evidenceRefsFrom(input.evidenceRefs);
    const stopReason = stopReasonFor({
      priorMode,
      requestedMode,
      reason,
      sessionState,
      capabilityDecision,
      budget,
      checks,
    });

    return cloneTransitionDecision({
      priorMode,
      requestedMode,
      effectiveMode: stopReason ? priorMode : requestedMode,
      decision: stopReason ? 'block' : 'allow',
      reason,
      policyVersion,
      sessionState,
      capabilityDecision,
      budget,
      checks,
      evidenceRefs,
      ...(stopReason ? { stopReason } : {}),
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    });
  }
}

function transitionReasonFrom(value: unknown): RuntimeModeTransitionReason {
  if (typeof value !== 'string' || !TRANSITION_REASONS.some(reason => reason === value)) {
    throw new RuntimeModeContractError('transition_material_invalid');
  }
  return value as RuntimeModeTransitionReason;
}

function policyVersionFrom(value: unknown): RuntimeModePolicyVersion {
  if (value !== RUNTIME_MODE_POLICY_VERSION) {
    throw new RuntimeModeContractError('policy_version_mismatch');
  }
  return value;
}

function sessionStateFrom(value: unknown): RuntimeModeSessionState {
  if (typeof value !== 'string' || !SESSION_STATES.some(state => state === value)) {
    throw new RuntimeModeContractError('transition_material_invalid');
  }
  return value as RuntimeModeSessionState;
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

function hasExactKeys(record: object, keys: readonly string[]): boolean {
  const actual = Reflect.ownKeys(record);
  return (
    actual.length === keys.length &&
    actual.every(key => typeof key === 'string' && keys.some(expected => expected === key))
  );
}

function stringRefsFrom(value: unknown, allowEmpty: boolean): readonly string[] {
  if (
    !Array.isArray(value) ||
    Reflect.getPrototypeOf(value) !== Array.prototype ||
    (!allowEmpty && value.length === 0) ||
    value.some(item => typeof item !== 'string' || !item.trim())
  ) {
    throw new RuntimeModeContractError('transition_material_invalid');
  }
  return value.map(item => (item as string).trim());
}

function budgetFrom(
  value: unknown,
  priorMode: HarnessExecutionMode,
  requestedMode: HarnessExecutionMode,
): RuntimeModeBudgetSnapshot {
  if (!isPlainRecord(value) || !hasExactKeys(value, BUDGET_KEYS)) {
    throw new RuntimeModeContractError('budget_material_invalid');
  }
  const catalog = RuntimeModePolicyCatalog.standard();
  const priorMaximum = catalog.derive({ mode: priorMode }).execution.budget;
  const requestedMaximum = catalog.derive({ mode: requestedMode }).execution.budget;
  const budget = {} as Record<keyof RuntimeModeBudgetSnapshot, number>;
  for (const key of BUDGET_KEYS) {
    const candidate = ownValue(value, key);
    if (
      !Number.isSafeInteger(candidate) ||
      (candidate as number) < 0 ||
      (candidate as number) > Math.min(priorMaximum[key], requestedMaximum[key])
    ) {
      throw new RuntimeModeContractError(
        Number.isSafeInteger(candidate) &&
          (candidate as number) > Math.min(priorMaximum[key], requestedMaximum[key])
          ? 'budget_widening_denied'
          : 'budget_material_invalid',
      );
    }
    budget[key] = candidate as number;
  }
  if (budget.parallelismBudget > Math.max(1, budget.workerBudget)) {
    throw new RuntimeModeContractError('budget_material_invalid');
  }
  return { ...budget };
}

function checksFrom(value: unknown): RuntimeModeTransitionChecksSnapshot {
  if (!isPlainRecord(value) || !hasExactKeys(value, CHECK_KEYS)) {
    throw new RuntimeModeContractError('transition_material_invalid');
  }
  const checks = {} as Record<keyof RuntimeModeTransitionChecksSnapshot, boolean>;
  for (const key of CHECK_KEYS) {
    const check = ownValue(value, key);
    if (typeof check !== 'boolean') {
      throw new RuntimeModeContractError('transition_material_invalid');
    }
    checks[key] = check;
  }
  return { ...checks };
}

function evidenceRefsFrom(value: unknown): readonly string[] {
  return stringRefsFrom(value, false);
}

function stopReasonFor(input: {
  readonly priorMode: HarnessExecutionMode;
  readonly requestedMode: HarnessExecutionMode;
  readonly reason: RuntimeModeTransitionReason;
  readonly sessionState: RuntimeModeSessionState;
  readonly capabilityDecision: RuntimeCapabilityDecisionSnapshot;
  readonly budget: RuntimeModeBudgetSnapshot;
  readonly checks: RuntimeModeTransitionChecksSnapshot;
}): RuntimeModeTransitionStopReason | undefined {
  if (input.sessionState !== 'active') return 'session_not_active';
  if (!RUNTIME_MODE_TRANSITION_TARGETS[input.priorMode].includes(input.requestedMode)) {
    return 'transition_not_allowed_by_catalog';
  }
  if (input.capabilityDecision.decision !== 'allow') {
    return 'capability_decision_blocks_transition';
  }
  if (
    input.priorMode === 'communication' &&
    input.requestedMode === 'single_task' &&
    input.reason === 'automatic_unprivileged' &&
    requestedPrivilegedCapability(input.capabilityDecision)
  ) {
    return 'automatic_transition_requests_privileged_capability';
  }
  if (
    (input.requestedMode === 'loop' || input.requestedMode === 'orchestration') &&
    (!input.checks.contextReevaluated ||
      !input.checks.capabilityReevaluated ||
      !input.checks.budgetReevaluated ||
      !input.checks.cancellationChecked)
  ) {
    return 'loop_transition_requires_reevaluation';
  }
  if (
    input.requestedMode === 'orchestration' &&
    input.priorMode !== 'orchestration' &&
    input.reason !== 'orchestration_required' &&
    input.reason !== 'explicit_user_request'
  ) {
    return 'orchestration_transition_requires_explicit_reason';
  }
  if (
    input.priorMode === 'loop' &&
    input.requestedMode === 'orchestration' &&
    (!input.checks.freshWorkerCostBudget ||
      input.budget.workerBudget <= 0 ||
      input.budget.costBudget <= 0)
  ) {
    return 'orchestration_transition_requires_fresh_worker_cost_budget';
  }
  return undefined;
}

function requestedPrivilegedCapability(decision: RuntimeCapabilityDecisionSnapshot): boolean {
  return [
    ...decision.allowedCapabilityIds,
    ...decision.degradedCapabilityIds,
    ...decision.deniedCapabilityIds,
  ].some(
    capability =>
      capability === 'workspace_read' ||
      capability === 'workspace_write' ||
      capability === 'agent_dispatch' ||
      capability === 'agent_delegate' ||
      capability === 'external_action',
  );
}

function cloneTransitionDecision(
  decision: RuntimeModeTransitionDecisionSnapshot,
): RuntimeModeTransitionDecisionSnapshot {
  const capabilityDecision = Object.freeze({
    ...decision.capabilityDecision,
    allowedCapabilityIds: Object.freeze([...decision.capabilityDecision.allowedCapabilityIds]),
    degradedCapabilityIds: Object.freeze([...decision.capabilityDecision.degradedCapabilityIds]),
    deniedCapabilityIds: Object.freeze([...decision.capabilityDecision.deniedCapabilityIds]),
    requiredActions: Object.freeze([...decision.capabilityDecision.requiredActions]),
  });
  return Object.freeze({
    ...decision,
    capabilityDecision,
    budget: Object.freeze({ ...decision.budget }),
    checks: Object.freeze({ ...decision.checks }),
    evidenceRefs: Object.freeze([...decision.evidenceRefs]),
  });
}
