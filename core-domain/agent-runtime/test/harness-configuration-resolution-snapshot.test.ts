import { describe, expect, it } from 'vitest';
import {
  projectAgentRuntimeHarnessConfigurationResolutionSnapshot,
  type AgentRuntimeHarnessConfigurationResolutionItem,
} from '../read-model.js';

describe('projectAgentRuntimeHarnessConfigurationResolutionSnapshot', () => {
  it('projects report-only configuration resolution counts without applying policy', () => {
    const resolutions: readonly AgentRuntimeHarnessConfigurationResolutionItem[] = [
      {
        configurationKey: 'tool_grant',
        requestedBy: 'personal_harness_settings',
        resolvedBy: 'project_harness',
        decision: 'rejected',
        reason: 'tool_grant_widening',
        requestedValue: 'filesystem_write_allowed',
        resolvedValue: 'filesystem_write_requires_approval',
        evidenceRefs: ['project_harness_boundary'],
        requiredNextAction: 'Request approval when write access is needed.',
      },
      {
        configurationKey: 'validation_intensity',
        requestedBy: 'personal_harness_settings',
        resolvedBy: 'personal_harness_settings',
        decision: 'default_selected',
        reason: 'allowed_personal_default',
        evidenceRefs: ['personal_validation_preference'],
      },
      {
        configurationKey: 'ownership_boundary',
        requestedBy: 'personal_harness_settings',
        resolvedBy: 'project_harness',
        decision: 'interruption_required',
        reason: 'project_boundary_override',
        evidenceRefs: ['module_ownership_map'],
        interruptionKind: 'boundary_uncertain',
      },
    ];

    const snapshot = projectAgentRuntimeHarnessConfigurationResolutionSnapshot({
      phaseId: 'agent-runtime-preparation',
      phaseName: 'Agent Runtime Preparation',
      resolutions,
    });

    expect(snapshot).toEqual({
      phaseId: 'agent-runtime-preparation',
      phaseName: 'Agent Runtime Preparation',
      resolutions,
      acceptedCount: 1,
      rejectedCount: 1,
      interruptionRequiredCount: 1,
      findingCount: 0,
      source: 'report_only',
    });
    expect(snapshot.resolutions).not.toBe(resolutions);
    expect(snapshot.resolutions[0]?.evidenceRefs).not.toBe(resolutions[0]?.evidenceRefs);
  });

  it('keeps advisory findings separate from resolved decisions', () => {
    expect(projectAgentRuntimeHarnessConfigurationResolutionSnapshot({
      phaseId: 'agent-runtime-preparation',
      resolutions: [],
      findings: ['missing_resolution_records'],
    })).toMatchObject({
      phaseId: 'agent-runtime-preparation',
      acceptedCount: 0,
      rejectedCount: 0,
      interruptionRequiredCount: 0,
      findingCount: 1,
      source: 'report_only',
    });
  });
});
