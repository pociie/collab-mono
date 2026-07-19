import { describe, expect, it } from 'vitest';
import {
  PromptRunPhaseCapabilityProjection,
} from './prompt-run-phase-capability-projection.js';
import type {
  AgentRuntimePhaseCapabilityBindingSnapshot,
} from '@collab/feature-agent-runtime/read-model';

function capabilityBinding(
  input?: Partial<AgentRuntimePhaseCapabilityBindingSnapshot>,
): AgentRuntimePhaseCapabilityBindingSnapshot {
  return {
    phaseId: 'agent-runtime-preparation',
    phaseName: 'Agent Runtime Preparation',
    primaryPattern: 'pipeline',
    roleRequirements: [
      {
        role: 'coordinator',
        responsibility: 'Align runtime preparation evidence.',
        requiredCapabilities: ['runtime_preparation_review', 'phase_interruption_materialization'],
        optionalCapabilities: ['observation_signal_collection'],
        forbiddenCapabilities: ['conversation_intent_classification'],
        skillBindings: [
          {
            skillId: 'domain-collaboration-refactor',
            source: 'resources_artifacts',
            purpose: 'Keep module ownership explicit.',
          },
        ],
        toolGrants: [
          {
            toolId: 'filesystem_read',
            grant: 'allowed',
            policyRef: 'project_harness_boundary',
          },
        ],
        hookBindings: [
          {
            hookId: 'pre_validation_boundary_review',
            timing: 'before_validation',
            purpose: 'Check public contract impact.',
          },
        ],
        outputContract: ['runtime_preparation_review'],
      },
      {
        role: 'reviewer',
        responsibility: 'Review report-only guardrails.',
        requiredCapabilities: ['governance_review'],
        outputContract: ['boundary_review_result'],
      },
    ],
    decision: 'fit',
    findingCount: 0,
    source: 'report_only',
    ...input,
  };
}

describe('PromptRunPhaseCapabilityProjection', () => {
  it('projects runtime-owned capability binding into a gateway-owned diagnostic view', () => {
    expect(PromptRunPhaseCapabilityProjection.from({
      runId: 'run-1',
      capabilityBinding: capabilityBinding(),
    })).toEqual({
      runId: 'run-1',
      phaseId: 'agent-runtime-preparation',
      phaseName: 'Agent Runtime Preparation',
      primaryPattern: 'pipeline',
      decision: 'fit',
      roleRequirementCount: 2,
      requiredCapabilityCount: 3,
      optionalCapabilityCount: 1,
      forbiddenCapabilityCount: 1,
      skillBindingCount: 1,
      toolGrantCount: 1,
      hookBindingCount: 1,
      findingCount: 0,
      source: 'report_only',
    });
  });

  it('keeps findings as diagnostics without turning them into gateway execution policy', () => {
    expect(PromptRunPhaseCapabilityProjection.from({
      runId: 'run-1',
      capabilityBinding: capabilityBinding({
        decision: 'partial',
        findingCount: 2,
      }),
    })).toMatchObject({
      decision: 'partial',
      findingCount: 2,
      source: 'report_only',
    });
  });
});
