import { describe, expect, it } from 'vitest';
import {
  HandoffTraceSection,
} from './runtime-preparation-trace-section.js';
import {
  RuntimePreparationTraceTimeline,
} from '../domain/trace/index.js';
import type {
  HandoffEvidenceGateInput,
  HandoffEvidenceGateReport,
  HandoffPackageSnapshot,
} from '../domain/handoff/index.js';

function handoffPackage(): HandoffPackageSnapshot {
  return {
    id: 'handoff-1',
    workflowDeclarationId: 'flow-1',
    continuationStateId: 'state-1',
    fromAgentId: 'orchestrator',
    toAgentId: 'reviewer',
    status: 'needs_context',
    task: {
      requestRefId: 'request-1',
      route: 'workspace_edit_plan',
      instruction: 'Review workspace edit plan.',
      outputKind: 'workspace_edit_plan',
    },
    initialContextRefs: [{
      id: 'ctx-file',
      kind: 'workspace_file',
      label: 'README.md',
      source: 'user_mention',
      required: true,
    }],
    artifactRefs: [],
    context: {
      initial: [],
      private: [],
      reusable: [{
        id: 'reuse-1',
        kind: 'workspace_file',
        label: 'Reusable file',
        source: 'session_store',
        freshness: 'fresh',
        propagation: 'reusable',
        reason: 'still useful',
      }],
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
      files: [],
      decisions: [],
      blockers: ['mission doc missing'],
      next: ['reload context'],
    },
    budget: {
      compactAtRatio: 0.8,
    },
    neverPropagate: [],
    reloadPlan: {
      requestIds: ['reload-1'],
      includeRefIds: ['ctx-file'],
      excludeRefIds: [],
      requiredContextKinds: ['workspace_file'],
      requiresOperatorReview: true,
    },
  };
}

describe('HandoffTraceSection', () => {
  it('records no handoff trace when the preparation has no handoff package', () => {
    const calls: HandoffEvidenceGateInput[] = [];
    const timeline = RuntimePreparationTraceTimeline.start();
    const section = new HandoffTraceSection({
      evaluateHandoffEvidenceGate: {
        conduct(input) {
          calls.push(input);
          return {
            status: 'passed',
            reloadRequests: [],
            missingEvidence: [],
            recommendedAction: 'continue',
          };
        },
      },
    });

    section.record({
      timeline,
      runId: 'run-1',
      requestRefId: 'request-1',
    });

    expect(calls).toEqual([]);
    expect(timeline.items()).toEqual([]);
  });

  it('records handoff package, evidence reload requests, and handoff summary in order', () => {
    const calls: HandoffEvidenceGateInput[] = [];
    const timeline = RuntimePreparationTraceTimeline.start();
    const report: HandoffEvidenceGateReport = {
      status: 'warning',
      missingEvidence: ['mission_doc'],
      recommendedAction: 'reload_context',
      reloadRequests: [{
        id: 'reload-request-1',
        runId: 'run-1',
        requestRefId: 'request-1',
        reason: 'missing_evidence',
        severity: 'warning',
        summary: 'mission doc missing',
        missingEvidence: ['mission_doc'],
        reloadPlan: {
          requiredContextKinds: ['handoff_document'],
          includeRefs: [],
          excludeRefs: [],
          preferLatestHandoff: true,
          requireOperatorReview: true,
        },
        status: 'open',
        createdAt: '2026-07-01T00:00:00.000Z',
      }],
    };
    const section = new HandoffTraceSection({
      evaluateHandoffEvidenceGate: {
        conduct(input) {
          calls.push(input);
          return report;
        },
      },
    });

    section.record({
      timeline,
      runId: 'run-1',
      requestRefId: 'request-1',
      handoffPackage: handoffPackage(),
    });

    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({
      runId: 'run-1',
      requestRefId: 'request-1',
      handoffPackage: {
        id: 'handoff-1',
      },
    });
    expect(calls[0]?.traces.map(trace => trace.type)).toEqual([
      'continuation_loaded',
      'handoff_package_created',
      'handoff_reload_loaded',
    ]);
    expect(timeline.items().map(item => item.kind)).toEqual([
      'continuation_loaded',
      'handoff_package_created',
      'handoff_reload_loaded',
      'handoff_reload_requested',
      'handoff',
    ]);
  });
});
