import { describe, expect, it } from 'vitest';
import {
  PromptRunPhaseProjection,
} from './prompt-run-phase-projection.js';

describe('PromptRunPhaseProjection', () => {
  it('projects a runtime phase pattern hint into a gateway-owned prompt-run view', () => {
    expect(PromptRunPhaseProjection.from({
      runId: 'run-1',
      patternHint: {
        phaseId: 'agent-runtime-preparation',
        phaseName: 'Agent Runtime Preparation',
        primaryPattern: 'pipeline',
        nestedPatterns: ['generator_validator'],
        confidence: 'high',
        source: 'report_only',
      },
      traceCount: 3,
    })).toEqual({
      runId: 'run-1',
      phaseId: 'agent-runtime-preparation',
      phaseName: 'Agent Runtime Preparation',
      pattern: {
        primaryPattern: 'pipeline',
        nestedPatterns: ['generator_validator'],
        confidence: 'high',
        source: 'report_only',
      },
      status: 'observed',
      interruption: undefined,
      traceCount: 3,
    });
  });

  it('projects an interruption without changing runtime ownership', () => {
    expect(PromptRunPhaseProjection.from({
      runId: 'run-1',
      patternHint: {
        phaseId: 'chat-gateway-prompt-run-phase-projection',
        primaryPattern: 'pipeline',
        nestedPatterns: ['expert_pool', 'generator_validator'],
        confidence: 'high',
        source: 'report_only',
      },
      interruption: {
        kind: 'coordination_required',
        owner: 'conversation',
        status: 'waiting_resume',
        summary: 'User decision is required before continuation.',
        requiredNextAction: 'Wait for coordination settlement.',
        resumeMaterial: {
          phaseId: 'chat-gateway-prompt-run-phase-projection',
          owner: 'conversation',
          evidenceRefs: ['coordination_request'],
          requiredNextAction: 'Resume after settlement.',
        },
      },
    })).toMatchObject({
      runId: 'run-1',
      phaseId: 'chat-gateway-prompt-run-phase-projection',
      status: 'waiting_interruption',
      interruption: {
        kind: 'coordination_required',
        owner: 'conversation',
        status: 'waiting_resume',
        resumeMaterial: {
          evidenceRefs: ['coordination_request'],
        },
      },
      traceCount: 0,
    });
  });

  it('copies resume material so prompt-run views cannot mutate runtime evidence', () => {
    const evidenceRefs = ['pre_execution_interruption_snapshot'];
    const snapshot = PromptRunPhaseProjection.from({
      runId: 'run-1',
      patternHint: {
        phaseId: 'chat-gateway-prompt-run-phase-projection',
        primaryPattern: 'pipeline',
        nestedPatterns: [],
        confidence: 'medium',
        source: 'report_only',
      },
      interruption: {
        kind: 'approval_required',
        owner: 'chat_gateway',
        status: 'waiting_resume',
        summary: 'Approval required.',
        resumeMaterial: {
          phaseId: 'chat-gateway-prompt-run-phase-projection',
          owner: 'chat_gateway',
          evidenceRefs,
          requiredNextAction: 'Resume after approval settlement.',
        },
      },
    });

    expect(snapshot.interruption?.resumeMaterial?.evidenceRefs).toEqual([
      'pre_execution_interruption_snapshot',
    ]);
    expect(snapshot.interruption?.resumeMaterial?.evidenceRefs).not.toBe(evidenceRefs);
  });
});
