const SAFE_REF = /^[A-Za-z0-9][A-Za-z0-9._:@+/-]{0,255}$/;
const SAFE_POLICY_ID = /^(?:\*|[A-Za-z0-9][A-Za-z0-9._:@+/*-]{0,255})$/;

export type AgentConfigurationScopeKind =
  | 'framework'
  | 'team'
  | 'personal_template'
  | 'runtime_assignment';

export type AgentConfigurationRetention = 'none' | 'turn' | 'session';

export interface AgentConfigurationLayer {
  readonly scope: AgentConfigurationScopeKind;
  readonly ref: string;
  readonly parentRef?: string;
  readonly allowedModelIds: readonly string[];
  readonly allowedCapabilityIds: readonly string[];
  readonly allowedEffectIds: readonly string[];
  readonly maxTurns: number;
  readonly retention: AgentConfigurationRetention;
  readonly instructionRefs: readonly string[];
  readonly instructionAppend: 'allow' | 'deny';
  readonly identityBoundary?: 'identity_free' | 'private_runtime';
}

export interface ScopedAgentConfigurationChain {
  readonly framework: AgentConfigurationLayer;
  readonly team: AgentConfigurationLayer;
  readonly personalTemplate: AgentConfigurationLayer;
  readonly runtimeAssignment: AgentConfigurationLayer;
}

export interface ResolvedScopedAgentConfiguration {
  readonly configurationRef: string;
  readonly scopeRefs: {
    readonly framework: string;
    readonly team: string;
    readonly personalTemplate: string;
    readonly runtimeAssignment: string;
  };
  readonly allowedModelIds: readonly string[];
  readonly allowedCapabilityIds: readonly string[];
  readonly allowedEffectIds: readonly string[];
  readonly maxTurns: number;
  readonly retention: AgentConfigurationRetention;
  readonly instructionRefs: readonly string[];
}

export type ScopedAgentConfigurationInvariantReason =
  | 'scope_kind_mismatch'
  | 'scope_ref_invalid'
  | 'parent_ref_mismatch'
  | 'policy_id_invalid'
  | 'policy_set_empty'
  | 'policy_widening'
  | 'turn_budget_invalid'
  | 'turn_budget_widening'
  | 'retention_invalid'
  | 'retention_widening'
  | 'instruction_ref_invalid'
  | 'instruction_append_forbidden'
  | 'instruction_append_widening'
  | 'personal_template_not_identity_free'
  | 'runtime_assignment_not_private'
  | 'runtime_instruction_forbidden';

export class ScopedAgentConfigurationInvariantError extends Error {
  readonly name = 'ScopedAgentConfigurationInvariantError';

  constructor(readonly reason: ScopedAgentConfigurationInvariantReason) {
    super(`scoped agent configuration invariant failed: ${reason}`);
  }
}

export function resolveScopedAgentConfiguration(
  chain: ScopedAgentConfigurationChain,
): ResolvedScopedAgentConfiguration {
  const framework = normalizeLayer(chain.framework, 'framework');
  const team = normalizeChild(chain.team, 'team', framework);
  const personalTemplate = normalizeChild(chain.personalTemplate, 'personal_template', team);
  const runtimeAssignment = normalizeChild(
    chain.runtimeAssignment,
    'runtime_assignment',
    personalTemplate,
  );

  if (personalTemplate.identityBoundary !== 'identity_free') {
    throw new ScopedAgentConfigurationInvariantError('personal_template_not_identity_free');
  }
  if (runtimeAssignment.identityBoundary !== 'private_runtime') {
    throw new ScopedAgentConfigurationInvariantError('runtime_assignment_not_private');
  }
  if (runtimeAssignment.instructionRefs.length > 0) {
    throw new ScopedAgentConfigurationInvariantError('runtime_instruction_forbidden');
  }

  return Object.freeze({
    configurationRef: runtimeAssignment.ref,
    scopeRefs: Object.freeze({
      framework: framework.ref,
      team: team.ref,
      personalTemplate: personalTemplate.ref,
      runtimeAssignment: runtimeAssignment.ref,
    }),
    allowedModelIds: runtimeAssignment.allowedModelIds,
    allowedCapabilityIds: runtimeAssignment.allowedCapabilityIds,
    allowedEffectIds: runtimeAssignment.allowedEffectIds,
    maxTurns: runtimeAssignment.maxTurns,
    retention: runtimeAssignment.retention,
    instructionRefs: Object.freeze([
      ...framework.instructionRefs,
      ...team.instructionRefs,
      ...personalTemplate.instructionRefs,
    ]),
  });
}

export function defaultScopedAgentConfigurationChain(
  maxTurns: number,
): ScopedAgentConfigurationChain {
  return Object.freeze({
    framework: defaultLayer({
      scope: 'framework',
      ref: 'framework:collab',
      maxTurns,
      instructionAppend: 'allow',
    }),
    team: defaultLayer({
      scope: 'team',
      ref: 'team:default',
      parentRef: 'framework:collab',
      maxTurns,
      instructionAppend: 'allow',
    }),
    personalTemplate: defaultLayer({
      scope: 'personal_template',
      ref: 'personal-template:default',
      parentRef: 'team:default',
      maxTurns,
      instructionAppend: 'deny',
      identityBoundary: 'identity_free',
    }),
    runtimeAssignment: defaultLayer({
      scope: 'runtime_assignment',
      ref: 'runtime-assignment:default',
      parentRef: 'personal-template:default',
      maxTurns,
      instructionAppend: 'deny',
      identityBoundary: 'private_runtime',
    }),
  });
}

function defaultLayer(input: {
  readonly scope: AgentConfigurationScopeKind;
  readonly ref: string;
  readonly parentRef?: string;
  readonly maxTurns: number;
  readonly instructionAppend: 'allow' | 'deny';
  readonly identityBoundary?: AgentConfigurationLayer['identityBoundary'];
}): AgentConfigurationLayer {
  return Object.freeze({
    scope: input.scope,
    ref: input.ref,
    ...(input.parentRef === undefined ? {} : { parentRef: input.parentRef }),
    allowedModelIds: Object.freeze(['*']),
    allowedCapabilityIds: Object.freeze(['model.generate']),
    allowedEffectIds: Object.freeze(['model.read-only']),
    maxTurns: input.maxTurns,
    retention: 'turn',
    instructionRefs: Object.freeze([]),
    instructionAppend: input.instructionAppend,
    ...(input.identityBoundary === undefined ? {} : { identityBoundary: input.identityBoundary }),
  });
}

function normalizeChild(
  layer: AgentConfigurationLayer,
  expectedScope: AgentConfigurationScopeKind,
  parent: AgentConfigurationLayer,
): AgentConfigurationLayer {
  const normalized = normalizeLayer(layer, expectedScope);
  if (normalized.parentRef !== parent.ref) {
    throw new ScopedAgentConfigurationInvariantError('parent_ref_mismatch');
  }
  assertSubset(normalized.allowedModelIds, parent.allowedModelIds);
  assertSubset(normalized.allowedCapabilityIds, parent.allowedCapabilityIds);
  assertSubset(normalized.allowedEffectIds, parent.allowedEffectIds);
  if (normalized.maxTurns > parent.maxTurns) {
    throw new ScopedAgentConfigurationInvariantError('turn_budget_widening');
  }
  if (retentionRank(normalized.retention) > retentionRank(parent.retention)) {
    throw new ScopedAgentConfigurationInvariantError('retention_widening');
  }
  if (normalized.instructionRefs.length > 0 && parent.instructionAppend !== 'allow') {
    throw new ScopedAgentConfigurationInvariantError('instruction_append_forbidden');
  }
  if (normalized.instructionAppend === 'allow' && parent.instructionAppend !== 'allow') {
    throw new ScopedAgentConfigurationInvariantError('instruction_append_widening');
  }
  return normalized;
}

function normalizeLayer(
  layer: AgentConfigurationLayer,
  expectedScope: AgentConfigurationScopeKind,
): AgentConfigurationLayer {
  if (layer.scope !== expectedScope) {
    throw new ScopedAgentConfigurationInvariantError('scope_kind_mismatch');
  }
  const ref = safeRef(layer.ref, 'scope_ref_invalid');
  const parentRef =
    layer.parentRef === undefined ? undefined : safeRef(layer.parentRef, 'scope_ref_invalid');
  if (expectedScope === 'framework' && parentRef !== undefined) {
    throw new ScopedAgentConfigurationInvariantError('parent_ref_mismatch');
  }
  if (expectedScope !== 'framework' && parentRef === undefined) {
    throw new ScopedAgentConfigurationInvariantError('parent_ref_mismatch');
  }
  if (!Number.isInteger(layer.maxTurns) || layer.maxTurns < 1 || layer.maxTurns > 3) {
    throw new ScopedAgentConfigurationInvariantError('turn_budget_invalid');
  }
  if (!['none', 'turn', 'session'].includes(layer.retention)) {
    throw new ScopedAgentConfigurationInvariantError('retention_invalid');
  }

  return Object.freeze({
    ...layer,
    ref,
    ...(parentRef === undefined ? {} : { parentRef }),
    allowedModelIds: normalizedPolicyIds(layer.allowedModelIds),
    allowedCapabilityIds: normalizedPolicyIds(layer.allowedCapabilityIds),
    allowedEffectIds: normalizedPolicyIds(layer.allowedEffectIds),
    instructionRefs: Object.freeze(
      [
        ...new Set(layer.instructionRefs.map(value => safeRef(value, 'instruction_ref_invalid'))),
      ].sort(),
    ),
  });
}

function normalizedPolicyIds(values: readonly string[]): readonly string[] {
  if (values.length === 0) {
    throw new ScopedAgentConfigurationInvariantError('policy_set_empty');
  }
  const normalized = [...new Set(values)].sort();
  if (normalized.some(value => !SAFE_POLICY_ID.test(value))) {
    throw new ScopedAgentConfigurationInvariantError('policy_id_invalid');
  }
  return Object.freeze(normalized);
}

function assertSubset(child: readonly string[], parent: readonly string[]): void {
  if (parent.includes('*')) return;
  if (child.includes('*') || child.some(value => !parent.includes(value))) {
    throw new ScopedAgentConfigurationInvariantError('policy_widening');
  }
}

function safeRef(value: string, reason: ScopedAgentConfigurationInvariantReason): string {
  if (!SAFE_REF.test(value)) throw new ScopedAgentConfigurationInvariantError(reason);
  return value;
}

function retentionRank(value: AgentConfigurationRetention): number {
  return { none: 0, turn: 1, session: 2 }[value];
}
