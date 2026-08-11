import { describe, expect, it } from 'vitest';
import {
  PromptRunShadowMismatchClassifier,
  type PromptRunAgentRuntimeModelDecisionEvidence,
} from '../../../../../domain/prompt-run/shadow-mode/prompt-run-shadow-mismatch-classifier.js';

function shadow(input: {
  readonly workflow: string;
  readonly workstreams?: readonly string[];
  readonly workspaceStatus?: string;
}) {
  return {
    workflow: input.workflow,
    workstreams: input.workstreams ?? [],
    workspaceStatus: input.workspaceStatus ?? 'not_requested',
  };
}

function decision(
  qualityClass: 'economy' | 'balanced' | 'frontier' = 'balanced',
): PromptRunAgentRuntimeModelDecisionEvidence {
  return {
    status: 'decision_created',
    assignmentRef: 'assignment:test',
    contractRevision: 'model-cost-session-records-v1',
    decisionRef: 'decision:test',
    qualityClass,
    canonicalReasoningEffort: 'medium',
    narrowingOutcome: 'not_requested',
    budgetOutcome: 'within_budget',
    authorityEffect: 'none',
  };
}

describe('PromptRunShadowMismatchClassifier', () => {
  const classifier = new PromptRunShadowMismatchClassifier();

  it('uses only the closed value-free mismatch vocabulary', () => {
    const comparison = shadow({ workflow: 'single' });
    const categories = classifier.classify({
      selectionRejected: true,
      modelDecisionEvidence: decision('balanced'),
      shadow: comparison,
      legacy: {
        routeKind: 'workspace_edit_plan',
        topology: 'orchestrator_worker',
        modelTier: 'strong',
        selectedAgentRoles: ['design'],
        workspaceLookupPerformed: true,
      },
    });

    expect(categories).toEqual([
      'legacy_workspace_edit_front_back_expansion',
      'legacy_topology_differs_from_shadow_workflow',
      'legacy_model_tier_differs_from_shadow_profile',
      'legacy_design_without_explicit_capability',
      'legacy_specialist_claim_without_canonical_workstream',
      'legacy_workspace_resolution_when_not_requested',
      'shadow_selection_rejected',
    ]);
    expect(JSON.stringify(categories)).not.toMatch(/prompt|path|provider|model-name|reasoning/);
  });

  it('records status planning expansion without selecting a planning workstream', () => {
    const comparison = shadow({ workflow: 'direct' });

    expect(
      classifier.classify({
        selectionRejected: false,
        modelDecisionEvidence: decision('economy'),
        shadow: comparison,
        legacy: {
          routeKind: 'status_query',
          topology: 'direct',
          modelTier: 'small',
          selectedAgentRoles: [],
          workspaceLookupPerformed: false,
        },
      }),
    ).toEqual(['legacy_status_planning_expansion']);
    expect(comparison.workstreams).toEqual([]);
  });

  it('returns aligned when compatibility facts match the shadow', () => {
    const comparison = shadow({ workflow: 'direct' });

    expect(
      classifier.classify({
        selectionRejected: false,
        modelDecisionEvidence: decision('economy'),
        shadow: comparison,
        legacy: {
          routeKind: 'model_response',
          topology: 'direct',
          modelTier: 'small',
          selectedAgentRoles: [],
          workspaceLookupPerformed: false,
        },
      }),
    ).toEqual(['aligned']);
  });

  it('classifies only the actual legacy auto-route selection fact', () => {
    expect(classifier.legacyAutoRoute(true)).toBe('legacy_auto_route_without_mode_authority');
    expect(classifier.legacyAutoRoute(false)).toBeUndefined();
  });
});
