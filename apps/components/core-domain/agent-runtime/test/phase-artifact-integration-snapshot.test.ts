import { describe, expect, it } from 'vitest';
import {
  projectAgentRuntimePhaseArtifactIntegrationSnapshot,
  type AgentRuntimePhaseArtifactBinding,
} from '../read-model.js';

describe('projectAgentRuntimePhaseArtifactIntegrationSnapshot', () => {
  it('projects report-only artifact bindings and fitness evidence', () => {
    const artifactBindings: readonly AgentRuntimePhaseArtifactBinding[] = [
      {
        artifactId: 'loop-package-standard',
        artifactKind: 'loop_package',
        source: 'resources_artifacts',
        path: 'artifacts/loop-architecture/package/loop-package-standard.md',
        purpose: 'Provide reusable package structure criteria.',
        fitnessEvidence: {
          status: 'accepted',
          evidenceRefs: ['loop_package_check'],
          checkedBy: ['check_loop_package.py'],
        },
      },
      {
        artifactId: 'candidate-package',
        artifactKind: 'planning_document',
        source: 'project_harness',
        path: 'docs/plan/harness/harness-loop-phase-module-candidate-contract-notes.md',
        purpose: 'Record current candidate evidence.',
        fitnessEvidence: {
          status: 'advisory_findings',
          evidenceRefs: ['candidate_contract_note'],
          checkedBy: ['manual_review'],
        },
      },
    ];

    const snapshot = projectAgentRuntimePhaseArtifactIntegrationSnapshot({
      phaseId: 'agent-runtime-preparation',
      phaseName: 'Agent Runtime Preparation',
      artifactBindings,
    });

    expect(snapshot).toEqual({
      phaseId: 'agent-runtime-preparation',
      phaseName: 'Agent Runtime Preparation',
      artifactBindings,
      acceptedArtifactCount: 1,
      advisoryArtifactCount: 1,
      missingEvidenceArtifactCount: 0,
      findingCount: 0,
      source: 'report_only',
    });
    expect(snapshot.artifactBindings).not.toBe(artifactBindings);
    expect(snapshot.artifactBindings[0]?.fitnessEvidence.evidenceRefs).not.toBe(
      artifactBindings[0]?.fitnessEvidence.evidenceRefs,
    );
  });

  it('keeps advisory findings separate from package fitness status', () => {
    expect(
      projectAgentRuntimePhaseArtifactIntegrationSnapshot({
        phaseId: 'agent-runtime-preparation',
        artifactBindings: [],
        findings: ['missing_artifact_bindings'],
      }),
    ).toMatchObject({
      phaseId: 'agent-runtime-preparation',
      acceptedArtifactCount: 0,
      advisoryArtifactCount: 0,
      missingEvidenceArtifactCount: 0,
      findingCount: 1,
      source: 'report_only',
    });
  });
});
