import type {
  ActualExecutionContextSnapshot,
  ExecutionModeTransitionCheckpointSnapshot,
} from '../../../domain/execution-routing/index.js';
import type { RuntimeOpaqueReference } from '../../../domain/reference/runtime-opaque-reference.js';

export const ACTUAL_EXECUTION_MODE_CONTEXT_UNAVAILABLE_REASONS = Object.freeze([
  'source_unavailable',
  'session_not_found',
  'execution_context_missing',
  'checkpoint_missing',
] as const);

export type ActualExecutionModeContextUnavailableReason =
  (typeof ACTUAL_EXECUTION_MODE_CONTEXT_UNAVAILABLE_REASONS)[number];

export interface ReadActualExecutionModeContextInput {
  readonly sessionRef: RuntimeOpaqueReference;
}

export interface UnavailableActualExecutionModeContext {
  readonly status: 'unavailable';
  readonly reason: ActualExecutionModeContextUnavailableReason;
}

export interface AttestedActualExecutionModeContext {
  readonly status: 'attested';
  readonly sessionRef: RuntimeOpaqueReference;
  readonly canonicalSessionRevision: number;
  readonly canonicalProjectionRevision: number;
  readonly projectionFreshness: 'fresh' | 'stale';
  readonly executionContext: ActualExecutionContextSnapshot;
  readonly checkpoint: ExecutionModeTransitionCheckpointSnapshot;
  readonly evidenceRefs: readonly RuntimeOpaqueReference[];
}

export type ActualExecutionModeContextReadResult =
  | UnavailableActualExecutionModeContext
  | AttestedActualExecutionModeContext;

export interface ActualExecutionModeContextReader {
  read(input: ReadActualExecutionModeContextInput): Promise<ActualExecutionModeContextReadResult>;
}
