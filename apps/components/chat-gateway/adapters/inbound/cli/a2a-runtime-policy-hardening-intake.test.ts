import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  createA2ARuntimePolicyHardeningIntakeReport,
  parseA2ARuntimePolicyHardeningIntakeArgs,
} from './a2a-runtime-policy-hardening-intake.js';

describe('A2A runtime policy hardening intake', () => {
  it('asks for a lifecycle hardening decision when A2A policy evidence is present', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'a2a-hardening-intake-'));
    const cliEvidencePath = join(tempDir, 'cli-evidence.json');
    const outputPath = join(tempDir, 'promotion-intake.json');
    await writeFile(cliEvidencePath, JSON.stringify(cliEvidence({
      interruptionProjectionCount: 1,
      projectionStatusCounts: { waiting: 1 },
      interruptionCount: 1,
      agentRuntimeInterruptionCount: 1,
      interruptionKindCounts: { runtime_policy_interruption: 1 },
      ownerCounts: { agent_runtime: 1 },
      evidenceRefCount: 2,
      resumeRefCount: 1,
      rejectedReasonCounts: { a2a_missing_contract: 1 },
      collaborationPolicySnapshotSummary: {
        observedCount: 1,
        requestedModeCounts: { a2a_policy_controlled: 1 },
        selectedModeCounts: { local_phase_execution: 1 },
        a2aEligibilityCounts: { interruption_required: 1 },
        rejectedReasonCounts: {
          a2a_not_justified: 1,
          a2a_missing_contract: 1,
        },
        totals: {
          contractCount: 0,
          riskControlCount: 0,
          rejectedReasonCount: 2,
          findingCount: 1,
        },
      },
    })), 'utf8');

    const report = await createA2ARuntimePolicyHardeningIntakeReport({
      cliEvidencePath,
      outputPath,
    });

    expect(report.observation).toMatchObject({
      observed: true,
      interruptionProjectionCount: 1,
      interruptionCount: 1,
      agentRuntimeInterruptionCount: 1,
      collaborationPolicySnapshotObservedCount: 1,
      requestedModeCounts: { a2a_policy_controlled: 1 },
      selectedModeCounts: { local_phase_execution: 1 },
      a2aEligibilityCounts: { interruption_required: 1 },
      rejectedReasonCounts: {
        a2a_not_justified: 1,
        a2a_missing_contract: 2,
      },
    });
    expect(report.promotionIntakeDraft).toMatchObject({
      selectedCandidate: 'a2a_runtime_behavior',
      promotionDecision: 'ask_user_for_decision',
      decisionClassification: 'lifecycle_hardening_decision_required',
      selectedArchitecturePattern: 'generator_validator',
      ownerModule: 'harness-plan-workflow',
      changedArtifact: 'A2A lifecycle hardening target selection',
      typescriptHandoffTarget: 'agent-runtime',
      runtimeImpact: 'report_only',
      publicSurfaceImpact: 'none',
      nextPacket: 'targeted question for A2A lifecycle hardening decision',
    });
    expect(report.lifecycleControlBoundarySignal).toBe(
      'lifecycleControlBoundary: decision_required; decisionClassification=lifecycle_hardening_decision_required; policyEvidence=observed; requiredBeforeA2A=lifecycle owner/root,budget controls,aggregation rule,stop condition,rollback path,tool boundary,regression evidence; runtimePermission=not_selected',
    );
    expect(report.promotionIntakeDraft.perspectiveFindings).toEqual([
      expect.stringContaining('runtime_policy_reviewer observed 1'),
      expect.stringContaining('A2A policy evidence signal'),
      expect.stringContaining('lifecycleControlBoundary: decision_required'),
      expect.stringContaining('module_owner_reviewer keeps'),
      expect.stringContaining('test_scope_reviewer requires'),
      expect.stringContaining('tool boundary'),
    ]);
    expect(report.promotionIntakeDraft.evidenceSearchPlan).toContain(
      'A2A policy evidence signal: observed=true; decisionClassification=lifecycle_hardening_decision_required; interruptionProjectionCount=1; interruptionCount=1; agentRuntimeInterruptionCount=1; collaborationPolicySnapshotObservedCount=1; requestedModes=a2a_policy_controlled:1; selectedModes=local_phase_execution:1; a2aEligibility=interruption_required:1; rejectedReasons=a2a_missing_contract:2,a2a_not_justified:1; totals=contractCount:0,findingCount:1,rejectedReasonCount:2,riskControlCount:0',
    );
    expect(report.promotionIntakeDraft.evidenceSearchPlan).toContain(
      'lifecycleControlBoundary: decision_required; decisionClassification=lifecycle_hardening_decision_required; policyEvidence=observed; requiredBeforeA2A=lifecycle owner/root,budget controls,aggregation rule,stop condition,rollback path,tool boundary,regression evidence; runtimePermission=not_selected',
    );
    expect(report.promotionIntakeDraft.evidenceSearchPlan).toContain(
      'Inspect lifecycle, budget, aggregation, stop condition, rollback, tool boundary, and regression requirements before opening A2A runtime behavior.',
    );
    expect(report.promotionIntakeDraft.rejectedEvidence).toContain(
      'Do not open runtime A2A behavior without lifecycle, budget, aggregation, stop, rollback, tool boundary, and regression evidence.',
    );
    const saved = JSON.parse(await readFile(outputPath, 'utf8')) as typeof report.promotionIntakeDraft;
    expect(saved).toMatchObject({
      selectedCandidate: 'a2a_runtime_behavior',
      promotionDecision: 'ask_user_for_decision',
      decisionClassification: 'lifecycle_hardening_decision_required',
    });
  });

  it('rejects or defers lifecycle hardening when A2A policy evidence is absent', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'a2a-hardening-intake-'));
    const cliEvidencePath = join(tempDir, 'cli-evidence.json');
    await writeFile(cliEvidencePath, JSON.stringify(cliEvidence({
      interruptionProjectionCount: 0,
      interruptionCount: 0,
      agentRuntimeInterruptionCount: 0,
      rejectedReasonCounts: {},
      collaborationPolicySnapshotSummary: {
        observedCount: 0,
        requestedModeCounts: {},
        selectedModeCounts: {},
        a2aEligibilityCounts: {},
        rejectedReasonCounts: {},
        totals: {},
      },
    })), 'utf8');

    const report = await createA2ARuntimePolicyHardeningIntakeReport({
      cliEvidencePath,
    });

    expect(report.observation).toMatchObject({
      observed: false,
      missingReason: 'runtime_policy_interruption_not_observed',
    });
    expect(report.promotionIntakeDraft).toMatchObject({
      selectedCandidate: 'a2a_runtime_behavior',
      promotionDecision: 'reject_or_defer',
      decisionClassification: 'policy_evidence_absent',
      ownerModule: 'harness-plan-workflow',
      changedArtifact: 'A2A runtime policy evidence selection',
      typescriptHandoffTarget: 'not_applicable_support_only',
      runtimeImpact: 'none',
      nextPacket: 'reject or defer A2A lifecycle hardening until runtime policy evidence appears',
    });
    expect(report.promotionIntakeDraft.rejectedEvidence).toContain(
      'Do not promote A2A runtime behavior without runtime policy interruption or collaboration policy evidence.',
    );
    expect(report.promotionIntakeDraft.rejectedEvidence).toContain(
      'Do not open runtime A2A behavior without lifecycle, budget, aggregation, stop, rollback, tool boundary, and regression evidence.',
    );
    expect(report.lifecycleControlBoundarySignal).toBe(
      'lifecycleControlBoundary: not_selected; decisionClassification=policy_evidence_absent; policyEvidence=absent; requiredBeforeA2A=lifecycle owner/root,budget controls,aggregation rule,stop condition,rollback path,tool boundary,regression evidence; fallback=local_phase_execution',
    );
    expect(report.promotionIntakeDraft.evidenceSearchPlan).toContain(
      'lifecycleControlBoundary: not_selected; decisionClassification=policy_evidence_absent; policyEvidence=absent; requiredBeforeA2A=lifecycle owner/root,budget controls,aggregation rule,stop condition,rollback path,tool boundary,regression evidence; fallback=local_phase_execution',
    );
    expect(report.promotionIntakeDraft.rejectedEvidence).toContain(
      'lifecycleControlBoundary: not_selected; decisionClassification=policy_evidence_absent; policyEvidence=absent; requiredBeforeA2A=lifecycle owner/root,budget controls,aggregation rule,stop condition,rollback path,tool boundary,regression evidence; fallback=local_phase_execution',
    );
    expect(report.promotionIntakeDraft.rejectedEvidence).toContain(
      'A2A policy evidence signal: observed=false; decisionClassification=policy_evidence_absent; interruptionProjectionCount=0; interruptionCount=0; agentRuntimeInterruptionCount=0; collaborationPolicySnapshotObservedCount=0; requestedModes=none; selectedModes=none; a2aEligibility=none; rejectedReasons=none; totals=none; missingReason=runtime_policy_interruption_not_observed',
    );
  });

  it('rejects missing CLI evidence arguments', () => {
    expect(() => parseA2ARuntimePolicyHardeningIntakeArgs([])).toThrow('--cli-evidence is required.');
  });
});

function cliEvidence(runtimePolicyInterruptionSummary: Record<string, unknown>): Record<string, unknown> {
  return {
    runId: 'run-a2a',
    scenarioId: 'a2a-policy-review',
    status: 'captured_by_chat_gateway_cli',
    capturedEvidence: {
      runtimePolicyInterruptionSummary,
    },
  };
}
