import { describe, expect, it } from 'vitest';
import {
  projectAgentRuntimePhaseTelemetryObservationSnapshot,
  type WorkflowObservation,
} from '../read-model.js';

function observation(
  input?: Partial<WorkflowObservation>,
): WorkflowObservation {
  return {
    runId: 'run-1',
    declarationId: 'runtime-preparation',
    capturedAt: new Date('2026-01-01T00:00:00.000Z'),
    spans: {
      agentTurns: 1,
      toolCalls: 2,
      failedToolCalls: 0,
      handoffs: 0,
      guardrailRejections: 0,
      totalTokens: 500,
      durationMs: 1200,
      reasoningSteps: 4,
    },
    outcome: 'completed',
    ...input,
  };
}

describe('projectAgentRuntimePhaseTelemetryObservationSnapshot', () => {
  it('projects runtime observations into report-only cost and latency evidence', () => {
    expect(projectAgentRuntimePhaseTelemetryObservationSnapshot({
      phaseId: 'agent-runtime-preparation',
      phaseName: 'Agent Runtime Preparation',
      observations: [
        observation(),
        observation({
          runId: 'run-2',
          declarationId: 'runtime-preparation',
          spans: {
            agentTurns: 2,
            toolCalls: 1,
            failedToolCalls: 1,
            handoffs: 1,
            guardrailRejections: 0,
            totalTokens: 700,
            durationMs: 800,
            reasoningSteps: 3,
          },
          outcome: 'policy_exceeded',
        }),
        observation({
          runId: 'run-2',
          declarationId: 'runtime-review',
          spans: {
            agentTurns: 1,
            toolCalls: 0,
            failedToolCalls: 0,
            handoffs: 0,
            guardrailRejections: 1,
            totalTokens: 300,
            durationMs: 1000,
            reasoningSteps: 2,
          },
          outcome: 'error',
        }),
      ],
    })).toEqual({
      phaseId: 'agent-runtime-preparation',
      phaseName: 'Agent Runtime Preparation',
      observationCount: 3,
      runIds: ['run-1', 'run-2'],
      declarationIds: ['runtime-preparation', 'runtime-review'],
      totalTokenCount: 1500,
      totalDurationMs: 3000,
      averageTokenCount: 500,
      averageDurationMs: 1000,
      maxDurationMs: 1200,
      failedOutcomeCount: 1,
      policyOutcomeCount: 1,
      costAndLatencyObserved: true,
      status: 'observed',
      source: 'runtime_observation',
    });
  });

  it('keeps missing telemetry as an observation gap instead of a hard gate', () => {
    expect(projectAgentRuntimePhaseTelemetryObservationSnapshot({
      phaseId: 'agent-runtime-preparation',
      observations: [],
    })).toMatchObject({
      observationCount: 0,
      totalTokenCount: 0,
      totalDurationMs: 0,
      averageTokenCount: 0,
      averageDurationMs: 0,
      maxDurationMs: 0,
      costAndLatencyObserved: false,
      status: 'not_observed',
      source: 'runtime_observation',
    });
  });
});
