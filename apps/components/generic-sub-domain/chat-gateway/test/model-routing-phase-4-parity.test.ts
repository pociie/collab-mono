import { describe, expect, it } from 'vitest';
import {
  PromptRunShadowMismatchClassifier,
  type PromptRunAgentRuntimeModelDecisionEvidence,
  type PromptRunShadowCanonicalReasoningEffort,
  type PromptRunShadowModelQualityClass,
} from '../domain/prompt-run/shadow-mode/prompt-run-shadow-mismatch-classifier.js';

const classifier = new PromptRunShadowMismatchClassifier();

function decision(input: {
  readonly qualityClass: PromptRunShadowModelQualityClass;
  readonly effort: PromptRunShadowCanonicalReasoningEffort;
  readonly narrowingOutcome?: 'not_requested' | 'satisfied' | 'rejected' | 'unknown';
  readonly budgetOutcome?: 'within_budget' | 'exceeded' | 'unknown';
}): PromptRunAgentRuntimeModelDecisionEvidence {
  return Object.freeze({
    status: 'decision_created',
    assignmentRef: 'assignment:phase-4',
    contractRevision: 'model-cost-session-records-v1',
    decisionRef: 'decision:phase-4',
    qualityClass: input.qualityClass,
    canonicalReasoningEffort: input.effort,
    narrowingOutcome: input.narrowingOutcome ?? 'not_requested',
    budgetOutcome: input.budgetOutcome ?? 'within_budget',
    authorityEffect: 'none',
  });
}

function tierFor(qualityClass: PromptRunShadowModelQualityClass): string {
  if (qualityClass === 'economy') return 'small';
  if (qualityClass === 'frontier') return 'strong';
  return 'default';
}

function shadowForLegacyMode(mode: string) {
  const workflow =
    mode === 'communication'
      ? 'direct'
      : mode === 'loop'
        ? 'loop'
        : mode === 'orchestration'
          ? 'orchestrated_loop'
          : 'single';
  return Object.freeze({
    workflow,
    workstreams: Object.freeze([]),
    workspaceStatus: 'not_requested',
  });
}

describe('provider-neutral model decision shadow parity', () => {
  it.each([
    ['communication', 'frontier', 'none'],
    ['investigation', 'economy', 'low'],
    ['single_task', 'balanced', 'medium'],
    ['loop', 'frontier', 'high'],
    ['orchestration', 'economy', 'xhigh'],
    ['session_control', 'balanced', 'max'],
  ] as const)(
    'uses Agent Runtime quality evidence for %s without giving mode-tier compatibility authority',
    (mode, qualityClass, effort) => {
      const shadow = shadowForLegacyMode(mode);
      const comparison = classifier.compare({
        selectionRejected: false,
        modelDecisionEvidence: decision({ qualityClass, effort }),
        shadow: {
          workflow: shadow.workflow,
          workstreams: shadow.workstreams,
          workspaceStatus: shadow.workspaceStatus,
        },
        legacy: {
          routeKind: 'model_response',
          topology: shadow.workflow,
          modelTier: tierFor(qualityClass),
          selectedAgentRoles: [],
          workspaceLookupPerformed: false,
        },
      });

      expect(comparison.mismatches).toEqual(['aligned']);
      expect(comparison.axes).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ axis: 'tier', status: 'aligned' }),
          expect.objectContaining({ axis: 'rejected_selection', status: 'aligned' }),
        ]),
      );
      expect(decision({ qualityClass, effort })).not.toHaveProperty('providerId');
      expect(decision({ qualityClass, effort })).not.toHaveProperty('modelId');
      expect(decision({ qualityClass, effort })).not.toHaveProperty('pricing');
    },
  );

  it('keeps unavailable quality, effort, decision, narrowing, and budget explicitly unknown', () => {
    const evidence: PromptRunAgentRuntimeModelDecisionEvidence = Object.freeze({
      status: 'unavailable',
      reason: 'missing_projection',
      decisionRef: 'unknown',
      qualityClass: 'unknown',
      canonicalReasoningEffort: 'unknown',
      narrowingOutcome: 'unknown',
      budgetOutcome: 'unknown',
      authorityEffect: 'none',
    });

    const comparison = classifier.compare({
      selectionRejected: false,
      modelDecisionEvidence: evidence,
      shadow: { workflow: 'direct', workstreams: [], workspaceStatus: 'not_requested' },
      legacy: {
        routeKind: 'model_response',
        topology: 'direct',
        modelTier: 'small',
        selectedAgentRoles: [],
        workspaceLookupPerformed: false,
      },
    });

    expect(evidence).toMatchObject({
      decisionRef: 'unknown',
      qualityClass: 'unknown',
      canonicalReasoningEffort: 'unknown',
      narrowingOutcome: 'unknown',
      budgetOutcome: 'unknown',
    });
    expect(comparison.axes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ axis: 'tier', status: 'unknown', mismatches: [] }),
        expect.objectContaining({
          axis: 'rejected_selection',
          status: 'unknown',
          mismatches: [],
        }),
      ]),
    );
    expect(comparison.mismatches).not.toContain('legacy_model_tier_differs_from_shadow_profile');
  });

  it('degrades inexact or provider-bearing decision material to unknown axes', () => {
    const inexact = {
      ...decision({ qualityClass: 'frontier', effort: 'max' }),
      providerId: 'must-not-cross-gateway-seam',
    } as unknown as PromptRunAgentRuntimeModelDecisionEvidence;

    const comparison = classifier.compare({
      selectionRejected: false,
      modelDecisionEvidence: inexact,
      shadow: { workflow: 'direct', workstreams: [], workspaceStatus: 'not_requested' },
      legacy: {
        routeKind: 'model_response',
        topology: 'direct',
        modelTier: 'small',
        selectedAgentRoles: [],
        workspaceLookupPerformed: false,
      },
    });

    expect(comparison.axes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ axis: 'tier', status: 'unknown' }),
        expect.objectContaining({ axis: 'rejected_selection', status: 'unknown' }),
      ]),
    );
    expect(comparison.mismatches).toEqual(['aligned']);
  });

  it.each([
    {
      label: 'explicit narrowing rejection',
      evidence: decision({
        qualityClass: 'balanced',
        effort: 'medium',
        narrowingOutcome: 'rejected',
      }),
      expected: 'mismatch',
    },
    {
      label: 'budget rejection',
      evidence: decision({
        qualityClass: 'balanced',
        effort: 'medium',
        narrowingOutcome: 'satisfied',
        budgetOutcome: 'exceeded',
      }),
      expected: 'mismatch',
    },
    {
      label: 'unknown narrowing and budget',
      evidence: decision({
        qualityClass: 'balanced',
        effort: 'medium',
        narrowingOutcome: 'unknown',
        budgetOutcome: 'unknown',
      }),
      expected: 'unknown',
    },
  ] as const)('attributes $label only to rejected selection', ({ evidence, expected }) => {
    const comparison = classifier.compare({
      selectionRejected: false,
      modelDecisionEvidence: evidence,
      shadow: { workflow: 'direct', workstreams: [], workspaceStatus: 'not_requested' },
      legacy: {
        routeKind: 'model_response',
        topology: 'direct',
        modelTier: 'default',
        selectedAgentRoles: [],
        workspaceLookupPerformed: false,
      },
    });

    expect(comparison.axes.find(axis => axis.axis === 'rejected_selection')).toMatchObject({
      status: expected,
      mismatches: expected === 'mismatch' ? ['shadow_selection_rejected'] : [],
    });
    expect(
      comparison.axes.filter(axis => axis.status === 'mismatch').map(axis => axis.axis),
    ).toEqual(expected === 'mismatch' ? ['rejected_selection'] : []);
  });

  it('attributes each observed difference to the closed Gateway comparison axes', () => {
    const comparison = classifier.compare({
      selectionRejected: true,
      modelDecisionEvidence: decision({ qualityClass: 'economy', effort: 'high' }),
      shadow: { workflow: 'single', workstreams: [], workspaceStatus: 'not_requested' },
      legacy: {
        routeKind: 'workspace_edit_plan',
        topology: 'orchestrator_worker',
        modelTier: 'strong',
        selectedAgentRoles: ['design'],
        workspaceLookupPerformed: true,
      },
    });

    expect(comparison.axes.map(axis => [axis.axis, axis.status])).toEqual([
      ['route', 'mismatch'],
      ['topology', 'mismatch'],
      ['tier', 'mismatch'],
      ['workstream_role', 'mismatch'],
      ['workspace', 'mismatch'],
      ['rejected_selection', 'mismatch'],
    ]);
    expect(comparison.mismatches).toEqual([
      'legacy_workspace_edit_front_back_expansion',
      'legacy_topology_differs_from_shadow_workflow',
      'legacy_model_tier_differs_from_shadow_profile',
      'legacy_design_without_explicit_capability',
      'legacy_specialist_claim_without_canonical_workstream',
      'legacy_workspace_resolution_when_not_requested',
      'shadow_selection_rejected',
    ]);
  });
});
