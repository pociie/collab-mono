import { describe, expect, it } from 'vitest';
import {
  createEvaluateHandoffEvidenceGateUseCase,
  DefaultHandoffEvidenceGateReportAssembler,
  type HandoffEvidenceGateReportAssembly,
} from '../application/use-cases/evaluate-handoff-evidence-gate-use-case.js';
import {
  createDefaultHandoffEvidenceRules,
  HandoffEvidenceGateEvaluator,
  HandoffReloadRequestMaterializer,
  type HandoffPackageSnapshot,
} from '../domain/handoff/index.js';

describe('createEvaluateHandoffEvidenceGateUseCase', () => {
  it('projects handoff evidence gate reports through the injected evaluator', () => {
    const evaluator = new HandoffEvidenceGateEvaluator(
      createDefaultHandoffEvidenceRules(),
      new HandoffReloadRequestMaterializer(),
    );

    const report = createEvaluateHandoffEvidenceGateUseCase({ evaluator }).conduct({
      runId: 'run-1',
      handoffPackage: handoffPackage(),
      traces: [],
      now: '2026-06-30T00:00:00.000Z',
    });

    expect(report.status).toBe('failed');
    expect(report.recommendedAction).toBe('open_handoff_review');
    expect(report.missingEvidence).toEqual(expect.arrayContaining([
      'continuation_loaded trace',
      'verification trace',
      'missing latest runtime trace',
    ]));
    expect(report.reloadRequests.length).toBeGreaterThan(0);
  });

  it('assembles handoff evidence gate reports through an injected collaborator', () => {
    const evaluator = new HandoffEvidenceGateEvaluator(
      createDefaultHandoffEvidenceRules(),
      new HandoffReloadRequestMaterializer(),
    );
    const received: unknown[] = [];
    const defaultAssembler = new DefaultHandoffEvidenceGateReportAssembler();
    const reportAssembler: HandoffEvidenceGateReportAssembly = {
      assemble(input) {
        const report = defaultAssembler.assemble(input);
        received.push({
          status: report.status,
          recommendedAction: report.recommendedAction,
          missingEvidenceCount: report.missingEvidence.length,
        });
        return report;
      },
    };

    const report = createEvaluateHandoffEvidenceGateUseCase({
      evaluator,
      reportAssembler,
    }).conduct({
      runId: 'run-1',
      handoffPackage: handoffPackage(),
      traces: [],
      now: '2026-06-30T00:00:00.000Z',
    });

    expect(report.status).toBe('failed');
    expect(received).toEqual([{
      status: 'failed',
      recommendedAction: 'open_handoff_review',
      missingEvidenceCount: 5,
    }]);
  });
});

function handoffPackage(): HandoffPackageSnapshot {
  return {
    id: 'handoff-coverage',
    workflowDeclarationId: 'workflow-1',
    continuationStateId: 'continuation-1',
    fromAgentId: 'frontend',
    toAgentId: 'reviewer',
    status: 'needs_context',
    task: {
      requestRefId: 'request-1',
      route: 'workspace_edit_plan',
      instruction: 'Review the proposed workspace edit.',
      outputKind: 'text',
    },
    initialContextRefs: [],
    artifactRefs: [],
    context: {
      initial: [],
      private: [],
      reusable: [],
      synthesisOnly: [],
      neverPropagate: [],
    },
    selectedCapabilities: {
      skills: [],
      mcps: [],
      assistantHooks: [],
      runtimePolicyHooks: [],
      tools: [],
    },
    summary: {
      status: 'needs_context',
      files: ['src/App.tsx'],
      decisions: ['stateMatch=42%:blocked'],
      blockers: ['missing latest runtime trace'],
      next: ['reload context'],
    },
    budget: {
      compactAtRatio: 0.8,
    },
    neverPropagate: [],
  };
}
