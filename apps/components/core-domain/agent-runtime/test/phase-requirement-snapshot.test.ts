import { describe, expect, it } from 'vitest';
import {
  projectAgentRuntimePhaseRequirementSnapshot,
  type AgentRuntimePhaseAgentRoleRequirement,
  type AgentRuntimePhaseArtifactBinding,
  type AgentRuntimeHarnessConfigurationResolutionItem,
  type AgentRuntimePhaseInterruptionMaterial,
} from '../read-model.js';

describe('projectAgentRuntimePhaseRequirementSnapshot', () => {
  it('projects phase requirements as runtime-owned preparation decision material', () => {
    const roleRequirements: readonly AgentRuntimePhaseAgentRoleRequirement[] = [
      {
        role: 'coordinator',
        responsibility: 'Preserve runtime preparation order while binding phase evidence.',
        requiredCapabilities: ['runtime_preparation_review'],
        optionalCapabilities: ['phase_observation_mapping'],
        skillBindings: [
          {
            skillId: 'loop-plan-generation',
            source: 'resources_artifacts',
            purpose: 'Classify plan phases without hard-coded workflow mapping.',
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
            hookId: 'phase_validation_gate',
            timing: 'before_validation',
            purpose: 'Check module boundary evidence before accepting runtime material.',
          },
        ],
        outputContract: ['runtime_phase_requirement'],
      },
    ];
    const artifactBindings: readonly AgentRuntimePhaseArtifactBinding[] = [
      {
        artifactId: 'phase-pattern-vocabulary',
        artifactKind: 'vocabulary',
        source: 'loop_architecture_artifact',
        path: 'artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-pattern-selection-vocabulary.json',
        purpose: 'Provide reusable pattern vocabulary.',
        fitnessEvidence: {
          status: 'accepted',
          evidenceRefs: ['phase_pattern_vocabulary'],
          checkedBy: ['manual_review'],
        },
      },
    ];
    const configurationResolutions: readonly AgentRuntimeHarnessConfigurationResolutionItem[] = [
      {
        configurationKey: 'a2a.mode',
        requestedBy: 'project_harness',
        resolvedBy: 'framework_harness',
        decision: 'accepted',
        reason: 'none',
        requestedValue: 'conditional',
        resolvedValue: 'conditional',
        evidenceRefs: ['phase_a2a_policy_reference'],
      },
    ];

    const snapshot = projectAgentRuntimePhaseRequirementSnapshot({
      phaseId: 'agent-runtime-preparation',
      phaseName: 'Agent Runtime Preparation',
      primaryPattern: 'pipeline',
      nestedPatterns: ['generator_validator'],
      roleRequirements,
      artifactBindings,
      configurationResolutions,
      validationRefs: ['typecheck', 'focused_runtime_tests'],
      observationCategories: ['validation_outcome', 'cost_and_latency'],
    });

    expect(snapshot).toEqual({
      phaseId: 'agent-runtime-preparation',
      phaseName: 'Agent Runtime Preparation',
      primaryPattern: 'pipeline',
      nestedPatterns: ['generator_validator'],
      capabilityDecision: 'fit',
      roleRequirements,
      artifactBindings,
      configurationResolutions,
      interruptions: [],
      validationRefs: ['typecheck', 'focused_runtime_tests'],
      observationCategories: ['validation_outcome', 'cost_and_latency'],
      agentRoleCount: 1,
      skillBindingCount: 1,
      toolGrantCount: 1,
      hookBindingCount: 1,
      artifactBindingCount: 1,
      configurationDecisionCount: 1,
      interruptionCount: 0,
      validationRefCount: 2,
      observationCategoryCount: 2,
      findingCount: 0,
      decision: 'ready',
      source: 'report_only',
    });
    expect(snapshot.roleRequirements).not.toBe(roleRequirements);
    expect(snapshot.roleRequirements[0]?.skillBindings?.[0]).not.toBe(
      roleRequirements[0]?.skillBindings?.[0],
    );
    expect(snapshot.artifactBindings[0]?.fitnessEvidence.evidenceRefs).not.toBe(
      artifactBindings[0]?.fitnessEvidence.evidenceRefs,
    );
    expect(snapshot.configurationResolutions[0]?.evidenceRefs).not.toBe(
      configurationResolutions[0]?.evidenceRefs,
    );
  });

  it('classifies findings and advisory artifacts as review material', () => {
    const snapshot = projectAgentRuntimePhaseRequirementSnapshot({
      phaseId: 'agent-runtime-preparation',
      primaryPattern: 'pipeline',
      artifactBindings: [
        {
          artifactId: 'runtime-preparation-candidate',
          artifactKind: 'example_candidate',
          source: 'agent_runtime_fixture',
          path: 'apps/components/core-domain/agent-runtime/test/fixtures/harness/runtime-preparation-phase-candidate.json',
          purpose: 'Provide candidate evidence only.',
          fitnessEvidence: {
            status: 'advisory_findings',
            evidenceRefs: ['candidate_review'],
            checkedBy: ['manual_review'],
          },
        },
      ],
      findings: ['candidate_requires_review'],
    });

    expect(snapshot).toMatchObject({
      phaseId: 'agent-runtime-preparation',
      capabilityDecision: 'partial',
      artifactBindingCount: 1,
      findingCount: 1,
      decision: 'review_required',
      source: 'report_only',
    });
  });

  it('classifies interruptions and blocking evidence without mutating lifecycle roots', () => {
    const interruptions: readonly AgentRuntimePhaseInterruptionMaterial[] = [
      {
        kind: 'approval_required',
        owner: 'agent_runtime',
        status: 'waiting_resume',
        summary: 'A2A execution requires explicit policy evidence before runtime use.',
        requiredNextAction: 'Wait for A2A policy settlement.',
        resumeMaterial: {
          phaseId: 'agent-runtime-collaboration-policy',
          owner: 'agent_runtime',
          evidenceRefs: ['phase_a2a_policy_reference'],
          policyRefs: ['no_a2a_without_contract'],
          requiredNextAction: 'Resume after policy evidence is attached.',
        },
      },
    ];

    expect(
      projectAgentRuntimePhaseRequirementSnapshot({
        phaseId: 'agent-runtime-collaboration-policy',
        primaryPattern: 'supervisor',
        interruptions,
      }),
    ).toMatchObject({
      interruptionCount: 1,
      decision: 'interruption_required',
    });

    expect(
      projectAgentRuntimePhaseRequirementSnapshot({
        phaseId: 'agent-runtime-collaboration-policy',
        primaryPattern: 'supervisor',
        interruptions: [
          {
            ...interruptions[0],
            status: 'blocked',
          },
        ],
      }),
    ).toMatchObject({
      interruptionCount: 1,
      decision: 'blocked',
    });
  });
});
