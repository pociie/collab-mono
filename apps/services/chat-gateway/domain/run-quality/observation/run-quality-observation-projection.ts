import type { WorkflowObservation } from '../snapshot/run-quality-runtime-snapshots.js';
import {
  confidenceObservation,
  consensusObservation,
  outcomeForRunStatus,
} from './run-quality-confidence-observation.js';
import {
  contextObservation,
} from './run-quality-context-observation.js';
import type {
  RunQualityObservedOrchestratorRun,
  RunQualityObservedSubAgentRun,
  RunQualityStatus,
  RunQualityTrace,
} from './run-quality-observation-types.js';
import {
  policyObservation,
} from './run-quality-policy-observation.js';
import {
  spansFor,
} from './run-quality-span-observation.js';

export type {
  RunQualityObservedOrchestratorRun,
  RunQualityObservedRun,
  RunQualityObservedSubAgentRun,
  RunQualityStatus,
  RunQualityTrace,
} from './run-quality-observation-types.js';

export type RunQualityOrchestratorObservationStep =
  | {
      readonly kind: 'captured';
      readonly observation: WorkflowObservation;
    }
  | {
      readonly kind: 'skipped';
      readonly reason: 'missing_consensus';
    };

export class RunQualityObservationProjection {
  static subAgent(input: {
    readonly run: RunQualityObservedSubAgentRun;
    readonly status: RunQualityStatus;
    readonly traces: readonly RunQualityTrace[];
    readonly latestConfidenceTrace?: RunQualityTrace;
    readonly dynamicFlowId: string;
    readonly now?: number;
  }): WorkflowObservation {
    const outcome = outcomeForRunStatus(input.status);
    const startedAt = input.run.startedAt ?? input.run.createdAt;
    const observedAt = input.now ?? Date.now();
    const completedAt = input.run.completedAt ?? observedAt;
    return {
      runId: input.run.id,
      declarationId: input.run.flowId ?? input.dynamicFlowId,
      capturedAt: new Date(observedAt),
      confidence: confidenceObservation(input.latestConfidenceTrace, outcome),
      context: contextObservation(input.run, input.traces),
      policy: policyObservation(input.run, input.traces, input.status),
      spans: spansFor({
        traces: input.traces,
        agentTurns: 1,
        startedAt,
        completedAt,
      }),
      outcome,
    };
  }

  static orchestratorStep(input: {
    readonly run: RunQualityObservedOrchestratorRun;
    readonly status: RunQualityStatus;
    readonly traces: readonly RunQualityTrace[];
    readonly latestConsensusTrace?: RunQualityTrace;
    readonly dynamicFlowId: string;
    readonly now?: number;
  }): RunQualityOrchestratorObservationStep {
    const consensus = consensusObservation(input.latestConsensusTrace);
    if (!consensus) {
      return {
        kind: 'skipped',
        reason: 'missing_consensus',
      };
    }
    const outcome = outcomeForRunStatus(input.status);
    const startedAt = input.run.startedAt ?? input.run.createdAt;
    const observedAt = input.now ?? Date.now();
    const completedAt = input.run.completedAt ?? observedAt;
    return {
      kind: 'captured',
      observation: {
        runId: input.run.id,
        declarationId: input.run.boundFlowIds?.[0] ?? input.dynamicFlowId,
        capturedAt: new Date(observedAt),
        consensus,
        context: contextObservation(input.run, input.traces),
        policy: policyObservation(input.run, input.traces, input.status),
        spans: spansFor({
          traces: input.traces,
          agentTurns: input.run.subAgentRunIds.length,
          startedAt,
          completedAt,
          guardrailRejections: consensus.decision === 'stop' || consensus.decision === 'request_context' ? 1 : 0,
        }),
        outcome,
      },
    };
  }
}
