import { describe, expect, it, vi } from 'vitest';
import { RunGatewayPublisherService } from '../adapters/outbound/socket/run-gateway-publisher.service.js';
import {
  PromptRunPublicStatusView,
  type PromptRunPublicStatusSnapshot,
  type PromptRunPublicStatusViewSnapshot,
  type PromptRunPublicSubAgentView,
} from '../domain/prompt-run/reply/prompt-run-public-status-view.js';
import type { RuntimeManifestSnapshot } from '../domain/prompt-run/index.js';
import { PromptRunShadowMismatchClassifier } from '../domain/prompt-run/shadow-mode/prompt-run-shadow-mismatch-classifier.js';

type ModelCostPublicField =
  | 'cost'
  | 'costEnvelope'
  | 'modelCostEnvelope'
  | 'modelCostOutcome'
  | 'modelCostSummary'
  | 'modelDecision'
  | 'modelPolicyDecision'
  | 'modelSelectionDecision'
  | 'modelUsage'
  | 'modelUsageObservation'
  | 'normalizedUsage'
  | 'pricingSnapshot'
  | 'usage';

const publicContractHasNoModelCostFields: [
  Extract<keyof RuntimeManifestSnapshot, ModelCostPublicField>,
  Extract<keyof PromptRunPublicStatusViewSnapshot, ModelCostPublicField>,
  Extract<keyof PromptRunPublicSubAgentView, ModelCostPublicField>,
] extends [never, never, never]
  ? true
  : false = true;

const forbiddenModelCostFieldPattern =
  /costEnvelope|modelCost|modelDecision|modelPolicyDecision|modelSelectionDecision|modelUsage|normalizedUsage|pricingSnapshot/;

function statusSnapshot(
  overrides: Partial<PromptRunPublicStatusSnapshot> = {},
): PromptRunPublicStatusSnapshot {
  return {
    now: '2026-08-10T00:00:00.000Z',
    activeOrchestratorRuns: [],
    activeSubAgentRuns: [],
    recentCompletedOrchestratorRuns: [],
    recentCompletedSubAgentRuns: [],
    recentFailedRuns: [],
    tracesByRunId: {},
    manifestsById: {},
    pendingApprovals: [],
    activeCoordinations: [],
    recentResolvedCoordinations: [],
    activeNegotiationSessions: [],
    recentResolvedNegotiationSessions: [],
    ...overrides,
  };
}

describe('model routing public compatibility baseline', () => {
  it('keeps public socket payload bytes identical after a private quality-class comparison', () => {
    const publisher = new RunGatewayPublisherService();
    const manifest: RuntimeManifestSnapshot = {
      id: 'manifest-phase-4',
      runId: 'run-phase-4',
      providerId: 'openai',
      model: 'gpt-5.5-mini',
      skills: [],
      mcps: [],
      initScripts: [],
    };
    const before = vi.fn();
    const after = vi.fn();
    publisher.runtimeManifestSnapshotRecorded({ emit: before }, manifest);

    new PromptRunShadowMismatchClassifier().compare({
      selectionRejected: false,
      modelDecisionEvidence: {
        status: 'decision_created',
        assignmentRef: 'assignment:phase-4',
        contractRevision: 'model-cost-session-records-v1',
        decisionRef: 'decision:phase-4',
        qualityClass: 'frontier',
        canonicalReasoningEffort: 'max',
        narrowingOutcome: 'satisfied',
        budgetOutcome: 'within_budget',
        authorityEffect: 'none',
      },
      shadow: { workflow: 'direct', workstreams: [], workspaceStatus: 'not_requested' },
      legacy: {
        routeKind: 'model_response',
        topology: 'direct',
        modelTier: 'small',
        selectedAgentRoles: [],
        workspaceLookupPerformed: false,
      },
    });
    publisher.runtimeManifestSnapshotRecorded({ emit: after }, manifest);

    expect(JSON.stringify(after.mock.calls)).toBe(JSON.stringify(before.mock.calls));
    expect(JSON.stringify(after.mock.calls)).toBe(
      '[["runtime_manifest_snapshot",{"manifest":{"id":"manifest-phase-4","runId":"run-phase-4","providerId":"openai","model":"gpt-5.5-mini","skills":[],"mcps":[],"initScripts":[]}}]]',
    );
  });

  it('keeps the runtime manifest payload provider/model-only for model routing facts', () => {
    const emit = vi.fn();
    const publisher = new RunGatewayPublisherService();
    const manifest: RuntimeManifestSnapshot = {
      id: 'manifest-phase-0',
      runId: 'run-phase-0',
      providerId: 'openai',
      model: 'gpt-5.5',
      skills: [],
      mcps: [],
      initScripts: [],
    };

    publisher.runtimeManifestSnapshotRecorded({ emit }, manifest);

    expect(emit.mock.calls).toEqual([['runtime_manifest_snapshot', { manifest }]]);
    expect(JSON.stringify(emit.mock.calls)).not.toMatch(forbiddenModelCostFieldPattern);
  });

  it('keeps model-cost fields absent from the public status read model', () => {
    const view = PromptRunPublicStatusView.from({
      snapshot: statusSnapshot({
        recentCompletedSubAgentRuns: [
          {
            id: 'sub-phase-0',
            orchestratorRunId: 'run-phase-0',
            label: 'Compatibility worker',
            purpose: 'baseline',
            instruction: 'Freeze public compatibility.',
            status: 'completed',
            providerId: 'openai',
            model: 'gpt-5.5',
            output: {
              summary: 'Baseline captured.',
              content: 'No model-cost fields were published.',
            },
          },
        ],
      }),
      subAgentRunById: () => undefined,
    });

    expect(publicContractHasNoModelCostFields).toBe(true);
    expect(view.recentCompleted).toEqual([
      {
        label: 'Compatibility worker',
        purpose: 'baseline',
        status: 'completed',
        instruction: 'Freeze public compatibility.',
        provider: 'openai',
        model: 'gpt-5.5',
        phase: [],
        outputSummary: 'Baseline captured.',
        output: 'No model-cost fields were published.',
      },
    ]);
    expect(JSON.stringify(view)).not.toMatch(forbiddenModelCostFieldPattern);
  });
});
