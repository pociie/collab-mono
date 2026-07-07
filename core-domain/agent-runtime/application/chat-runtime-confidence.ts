import {
  ExecutionConfidenceRuntimeStatus,
  ExecutionTaskClassInference,
  ExecutionConfidenceTransitionSummary,
  type ExecutionConfidenceLowAction,
  type ExecutionConfidenceDecision,
  type ExecutionTaskClass,
} from '../domain/confidence/index.js';
import type { ContextRequestIntent } from './ports/inbound/inspect-context.js';
import type { ChatRuntimeContextRef } from '../domain/context-package/index.js';

export type ChatRuntimeConfidenceLowAction = ExecutionConfidenceLowAction;

export function inferChatRuntimeTaskClass(input: {
  readonly intent?: ContextRequestIntent;
  readonly agentScope?: readonly string[];
  readonly contextRefs?: readonly ChatRuntimeContextRef[];
}): ExecutionTaskClass {
  return ExecutionTaskClassInference.from(input).taskClass();
}

export function traceStatusForConfidenceDecision(
  decision: ExecutionConfidenceDecision | string,
): 'running' | 'success' | 'failed' {
  return ExecutionConfidenceRuntimeStatus.from(decision).value();
}

export function confidenceTransitionSummary(input: {
  readonly score: number;
  readonly threshold: number;
  readonly decision: ExecutionConfidenceDecision | string;
  readonly action?: ChatRuntimeConfidenceLowAction;
  readonly recommendedAgents?: readonly string[];
}): string {
  return ExecutionConfidenceTransitionSummary.from(input).summary();
}
