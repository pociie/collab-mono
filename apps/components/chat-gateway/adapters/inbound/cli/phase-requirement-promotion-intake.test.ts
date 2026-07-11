import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  createPhaseRequirementPromotionIntakeReport,
  parsePhaseRequirementPromotionIntakeArgs,
} from './phase-requirement-promotion-intake.js';

describe('phase requirement promotion intake', () => {
  it('asks for a runtime output target when phase requirement evidence is present', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'phase-requirement-intake-'));
    const cliEvidencePath = join(tempDir, 'cli-evidence.json');
    const outputPath = join(tempDir, 'promotion-intake.json');
    await writeFile(cliEvidencePath, JSON.stringify(cliEvidence({
      observedCount: 2,
      phaseIds: ['review', 'handoff'],
      decisions: {
        review_required: 1,
        interruption_required: 1,
      },
      totals: {
        agentRoleCount: 2,
        artifactBindingCount: 1,
        interruptionCount: 1,
        findingCount: 3,
        validationRefCount: 1,
      },
    })), 'utf8');

    const report = await createPhaseRequirementPromotionIntakeReport({
      cliEvidencePath,
      outputPath,
    });

    expect(report.observation).toMatchObject({
      observed: true,
      observedCount: 2,
      phaseIds: ['handoff', 'review'],
      decisions: {
        interruption_required: 1,
        review_required: 1,
      },
    });
    expect(report.promotionIntakeDraft).toMatchObject({
      selectedCandidate: 'runtime_phase_requirement_consumption',
      promotionDecision: 'ask_user_for_decision',
      decisionClassification: 'runtime_output_gap_decision_required',
      selectedArchitecturePattern: 'generator_validator',
      ownerModule: 'harness-plan-workflow',
      changedArtifact: 'phase requirement runtime behavior target selection',
      typescriptHandoffTarget: 'agent-runtime',
      runtimeImpact: 'report_only',
      publicSurfaceImpact: 'none',
      nextPacket: 'targeted question for runtime phase requirement consumption behavior target',
    });
    expect(report.promotionIntakeDraft.perspectiveFindings).toEqual([
      expect.stringContaining('runtime_policy_reviewer observed 2'),
      expect.stringContaining('phaseIds=handoff,review'),
      expect.stringContaining('module_owner_reviewer keeps'),
      expect.stringContaining('test_scope_reviewer requires'),
      expect.stringContaining('synthesis_reviewer asks'),
    ]);
    expect(report.promotionIntakeDraft.evidenceSearchPlan).toContain(
      'phase requirement evidence signal: observedCount=2; decisionClassification=runtime_output_gap_decision_required; phaseIds=handoff,review; decisions=interruption_required:1,review_required:1; totals=agentRoleCount:2,artifactBindingCount:1,findingCount:3,interruptionCount:1,validationRefCount:1',
    );
    const saved = JSON.parse(await readFile(outputPath, 'utf8')) as typeof report.promotionIntakeDraft;
    expect(saved).toMatchObject({
      selectedCandidate: 'runtime_phase_requirement_consumption',
      promotionDecision: 'ask_user_for_decision',
      decisionClassification: 'runtime_output_gap_decision_required',
    });
  });

  it('rejects or defers runtime consumption when phase requirement evidence is absent', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'phase-requirement-intake-'));
    const cliEvidencePath = join(tempDir, 'cli-evidence.json');
    await writeFile(cliEvidencePath, JSON.stringify(cliEvidence({
      observedCount: 0,
      phaseIds: [],
      decisions: {},
      totals: {},
    })), 'utf8');

    const report = await createPhaseRequirementPromotionIntakeReport({
      cliEvidencePath,
    });

    expect(report.observation).toMatchObject({
      observed: false,
      observedCount: 0,
      missingReason: 'phase_requirement_trace_not_observed',
    });
    expect(report.promotionIntakeDraft).toMatchObject({
      selectedCandidate: 'runtime_phase_requirement_consumption',
      promotionDecision: 'reject_or_defer',
      decisionClassification: 'phase_requirement_evidence_absent',
      ownerModule: 'harness-plan-workflow',
      changedArtifact: 'phase requirement evidence selection',
      typescriptHandoffTarget: 'not_applicable_support_only',
      runtimeImpact: 'none',
      nextPacket: 'reject or defer runtime phase requirement consumption until trace evidence appears',
    });
    expect(report.promotionIntakeDraft.rejectedEvidence).toContain(
      'Do not promote direct phase requirement consumption without emitted phase requirement trace evidence.',
    );
    expect(report.promotionIntakeDraft.rejectedEvidence).toContain(
      'phase requirement evidence signal: observedCount=0; decisionClassification=phase_requirement_evidence_absent; phaseIds=none; decisions=none; totals=none; missingReason=phase_requirement_trace_not_observed',
    );
  });

  it('rejects missing CLI evidence arguments', () => {
    expect(() => parsePhaseRequirementPromotionIntakeArgs([])).toThrow('--cli-evidence is required.');
  });
});

function cliEvidence(phaseRequirementTraceSummary: Record<string, unknown>): Record<string, unknown> {
  return {
    runId: 'run-phase',
    scenarioId: 'phase-requirement-review',
    status: 'captured_by_chat_gateway_cli',
    capturedEvidence: {
      phaseRequirementTraceSummary,
    },
  };
}
