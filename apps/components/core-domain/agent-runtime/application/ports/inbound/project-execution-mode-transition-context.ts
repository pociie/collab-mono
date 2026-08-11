import type {
  AcceptedCurrentExecutionEnvelopeSnapshot,
  CandidateExecutionEnvelopeSnapshot,
  ExecutionModeTransitionReadinessInput,
} from '../../../domain/execution-routing/index.js';
import type { RuntimeOpaqueReference } from '../../../domain/reference/runtime-opaque-reference.js';

export const EXECUTION_MODE_TRANSITION_CONTEXT_BLOCK_CODES = Object.freeze([
  'material_invalid',
  'source_unavailable',
  'session_not_found',
  'execution_context_missing',
  'checkpoint_missing',
  'session_reference_mismatch',
  'execution_context_binding_mismatch',
  'checkpoint_binding_mismatch',
  'checkpoint_not_accepted',
  'checkpoint_not_safe',
  'session_revision_stale',
  'projection_revision_stale',
  'projection_not_fresh',
  'candidate_envelope_not_fresh',
] as const);

export type ExecutionModeTransitionContextBlockCode =
  (typeof EXECUTION_MODE_TRANSITION_CONTEXT_BLOCK_CODES)[number];

export interface ProjectExecutionModeTransitionContextInput {
  readonly sessionRef: RuntimeOpaqueReference;
  readonly currentEnvelope: AcceptedCurrentExecutionEnvelopeSnapshot;
  readonly candidateEnvelope: CandidateExecutionEnvelopeSnapshot;
  readonly expectedSessionRevision: number;
  readonly expectedProjectionRevision: number;
  readonly evidenceRefs: readonly RuntimeOpaqueReference[];
}

interface ExecutionModeTransitionContextProjectionSafety {
  readonly authorityEffect: 'none';
  readonly runtimeEffect: 'none';
  readonly zeroGrant: true;
  readonly hardSafety: 'preserved';
  readonly finalEdgeEnforcement: 'required';
}

export interface ReadyExecutionModeTransitionContextProjection extends ExecutionModeTransitionContextProjectionSafety {
  readonly outcome: 'ready';
  readonly readinessInput: ExecutionModeTransitionReadinessInput;
}

export interface BlockedExecutionModeTransitionContextProjection extends ExecutionModeTransitionContextProjectionSafety {
  readonly outcome: 'blocked';
  readonly code: ExecutionModeTransitionContextBlockCode;
  readonly requiredActionRefs: readonly RuntimeOpaqueReference[];
  readonly evidenceRefs: readonly RuntimeOpaqueReference[];
}

export type ProjectedExecutionModeTransitionContext =
  | ReadyExecutionModeTransitionContextProjection
  | BlockedExecutionModeTransitionContextProjection;

export interface ProjectExecutionModeTransitionContext {
  conduct(
    input: ProjectExecutionModeTransitionContextInput,
  ): Promise<ProjectedExecutionModeTransitionContext>;
}
