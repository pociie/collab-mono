import { describe, expect, it } from 'vitest';
import {
  projectAgentRuntimePhaseCapabilityBindingSnapshot,
  type AgentRuntimePhaseAgentRoleRequirement,
} from '../read-model.js';

describe('projectAgentRuntimePhaseCapabilityBindingSnapshot', () => {
  it('projects report-only role and capability binding into a runtime-owned snapshot', () => {
    const roleRequirements: readonly AgentRuntimePhaseAgentRoleRequirement[] = [
      {
        role: 'coordinator',
        responsibility: 'Align runtime preparation evidence with phase interruption material.',
        requiredCapabilities: ['runtime_preparation_review'],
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
            purpose: 'Check public contract impact before accepting evidence.',
          },
        ],
        outputContract: ['runtime_preparation_review', 'phase_capability_fit'],
      },
    ];

    const snapshot = projectAgentRuntimePhaseCapabilityBindingSnapshot({
      phaseId: 'agent-runtime-preparation',
      phaseName: 'Agent Runtime Preparation',
      primaryPattern: 'pipeline',
      roleRequirements,
    });

    expect(snapshot).toEqual({
      phaseId: 'agent-runtime-preparation',
      phaseName: 'Agent Runtime Preparation',
      primaryPattern: 'pipeline',
      roleRequirements,
      decision: 'fit',
      findingCount: 0,
      source: 'report_only',
    });
    expect(snapshot.roleRequirements).not.toBe(roleRequirements);
    expect(snapshot.roleRequirements[0]?.requiredCapabilities).not.toBe(roleRequirements[0]?.requiredCapabilities);
    expect(snapshot.roleRequirements[0]?.skillBindings?.[0]).not.toBe(roleRequirements[0]?.skillBindings?.[0]);
  });

  it('defaults reports with findings to a partial decision', () => {
    const snapshot = projectAgentRuntimePhaseCapabilityBindingSnapshot({
      phaseId: 'agent-runtime-preparation',
      primaryPattern: 'pipeline',
      roleRequirements: [],
      findings: ['missing_role_field'],
    });

    expect(snapshot).toMatchObject({
      phaseId: 'agent-runtime-preparation',
      decision: 'partial',
      findingCount: 1,
      source: 'report_only',
    });
  });
});
