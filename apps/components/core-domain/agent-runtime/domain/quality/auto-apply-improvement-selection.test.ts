import { describe, expect, it } from 'vitest';
import {
  AutoApplyEvaluationMoment,
  AutoApplyImprovementSelection,
  AutoApplyEvaluationDay,
  autoApplyEligibility,
  autoApplyEligible,
  type AppliedImprovement,
  type ImprovementPolicy,
  type ImprovementProposal,
  type WorkflowQualityProfile,
} from './index.js';

const policy: ImprovementPolicy = {
  autoApplyThreshold: 85,
  proposeThreshold: 70,
  coolingPeriodHours: 24,
  maxAutoApplyPerDay: 2,
  requiredObservationCount: 5,
  safetyGateAutoApply: false,
};

function proposal(input: {
  readonly id: string;
  readonly confidence: number;
  readonly status?: ImprovementProposal['status'];
  readonly signalIds?: ImprovementProposal['signalIds'];
}): ImprovementProposal {
  return {
    id: input.id,
    confidence: input.confidence,
    status: input.status ?? 'pending',
    signalIds: input.signalIds ?? ['workflow.avg_prompt_runs_per_step'],
    target: {
      kind: 'agent_instruction',
      agentId: 'agent-1',
      appendix: 'Prefer compact evidence.',
      rationale: 'Repeated observations.',
    },
  };
}

function profile(proposals: readonly ImprovementProposal[]): WorkflowQualityProfile {
  return {
    id: 'profile-1',
    declarationId: 'decl-1',
    observations: [],
    signals: [],
    gates: [],
    proposals: [...proposals],
  };
}

function applied(input: { readonly id: string; readonly proposalId: string; readonly appliedAt: Date }): AppliedImprovement {
  return {
    id: input.id,
    proposalId: input.proposalId,
    appliedAt: input.appliedAt,
    autoApplied: true,
    target: {
      kind: 'agent_instruction',
      agentId: 'agent-1',
      appendix: 'Already applied.',
      rationale: 'Prior run.',
    },
    signalIds: ['workflow.avg_prompt_runs_per_step'],
    changeDescription: 'prior change',
    rollbackSnapshot: {},
  };
}

describe('AutoApplyImprovementSelection', () => {
  it('normalizes missing profile as an empty auto-apply selection', () => {
    const selection = AutoApplyImprovementSelection.fromOptionalProfile({
      recentImprovements: [],
      policy,
      evaluatedAt: new Date('2026-01-02T12:00:00.000Z'),
    }).selection();
    const snapshot = selection.snapshot();

    (snapshot.applied as string[]).push('mutated');
    (snapshot.skipped as string[]).push('mutated');

    expect(selection.hasAppliedProposals()).toBe(false);
    expect(selection.hasSkippedProposals()).toBe(false);
    expect(selection.appliedProposalIds()).toEqual([]);
    expect(selection.skippedProposalIds()).toEqual([]);
    expect(selection.snapshot()).toEqual({
      applied: [],
      skipped: [],
    });
  });

  it('selects only pending eligible proposals and enforces the daily cap', () => {
    const selectionRoot = AutoApplyImprovementSelection.from({
      profile: profile([
        proposal({ id: 'low-confidence', confidence: 70 }),
        proposal({ id: 'eligible-1', confidence: 95 }),
        proposal({ id: 'already-accepted', confidence: 99, status: 'accepted' }),
        proposal({ id: 'eligible-2', confidence: 90 }),
      ]),
      recentImprovements: [
        applied({
          id: 'applied-prior',
          proposalId: 'prior',
          appliedAt: new Date('2026-01-01T01:00:00.000Z'),
        }),
      ],
      policy,
      evaluatedAt: new Date('2026-01-02T12:00:00.000Z'),
    });
    const selection = selectionRoot.selection();

    expect(selection.hasAppliedProposals()).toBe(true);
    expect(selection.hasSkippedProposals()).toBe(true);
    expect(selection.appliedProposalIds()).toEqual(['eligible-1', 'eligible-2']);
    expect(selection.skippedProposalIds()).toEqual(['low-confidence']);
    expect(selection.snapshot()).toEqual({
      applied: ['eligible-1', 'eligible-2'],
      skipped: ['low-confidence'],
    });
    expect(selectionRoot.select()).toEqual(selection.snapshot());
  });

  it('skips proposals while cooling down from an earlier same-day application', () => {
    const selection = AutoApplyImprovementSelection.from({
      profile: profile([
        proposal({ id: 'eligible', confidence: 95 }),
      ]),
      recentImprovements: [
        applied({
          id: 'applied-today',
          proposalId: 'prior',
          appliedAt: new Date('2026-01-02T09:00:00.000Z'),
        }),
      ],
      policy,
      evaluatedAt: new Date('2026-01-02T12:00:00.000Z'),
    }).selection();

    expect(selection.hasAppliedProposals()).toBe(false);
    expect(selection.hasSkippedProposals()).toBe(true);
    expect(selection.snapshot()).toEqual({
      applied: [],
      skipped: ['eligible'],
    });
  });

  it('expresses the auto-apply evaluation day as recent improvement material', () => {
    const currentDay = AutoApplyEvaluationDay.from(new Date('2026-01-02T12:00:00.000Z'));
    const improvements = [
      applied({
        id: 'applied-yesterday',
        proposalId: 'prior-yesterday',
        appliedAt: new Date('2026-01-01T01:00:00.000Z'),
      }),
      applied({
        id: 'applied-today',
        proposalId: 'prior-today',
        appliedAt: new Date('2026-01-02T09:00:00.000Z'),
      }),
    ];
    const appliedToday = currentDay.appliedImprovementsFrom(improvements);

    improvements[1]!.signalIds.push('workflow.needs_review_ratio');
    appliedToday[0]!.signalIds.push('workflow.context_budget_warning_rate');

    expect(currentDay.appliedImprovementsFrom(improvements).map(improvement => improvement.id))
      .toEqual(['applied-today']);
    expect(currentDay.appliedImprovementsFrom(improvements)[0]?.signalIds)
      .toEqual(['workflow.avg_prompt_runs_per_step', 'workflow.needs_review_ratio']);
    expect(currentDay.lastAppliedAtFrom(appliedToday)?.toISOString())
      .toBe('2026-01-02T09:00:00.000Z');
    expect(AutoApplyEvaluationDay.from(new Date('2026-01-03T00:00:00.000Z'))
      .lastAppliedAtFrom([])).toBeNull();
  });

  it('expresses auto-apply evaluation time as an immutable policy value object', () => {
    const source = new Date('2026-01-02T12:00:00.000Z');
    const moment = AutoApplyEvaluationMoment.from(source);
    const snapshot = moment.evaluatedAt();

    source.setUTCFullYear(2030);
    snapshot.setUTCFullYear(2031);

    expect(moment.evaluatedAt().toISOString()).toBe('2026-01-02T12:00:00.000Z');
    expect(AutoApplyEvaluationMoment.now().evaluatedAt()).toBeInstanceOf(Date);
  });

  it('keeps safety-gate proposals manual even with high confidence', () => {
    const safetyProposal = proposal({
      id: 'safety',
      confidence: 100,
      signalIds: ['workflow.feedback_resolution_rate'],
    });
    const selection = AutoApplyImprovementSelection.from({
      profile: profile([
        safetyProposal,
      ]),
      recentImprovements: [],
      policy,
      evaluatedAt: new Date('2026-01-02T12:00:00.000Z'),
    }).selection();

    expect(selection.snapshot()).toEqual({
      applied: [],
      skipped: ['safety'],
    });

    const eligibility = autoApplyEligibility(
      safetyProposal,
      policy,
      0,
      null,
      new Date('2026-01-02T12:00:00.000Z'),
    );
    expect(eligibility.eligible()).toBe(false);
    expect(eligibility.reason()).toBe('safety_gate_requires_manual_review');
    expect(eligibility.snapshot()).toEqual({
      eligible: false,
      reason: 'safety_gate_requires_manual_review',
    });
    expect(autoApplyEligible(
      safetyProposal,
      policy,
      0,
      null,
      new Date('2026-01-02T12:00:00.000Z'),
    )).toBe(eligibility.eligible());
  });

  it('requires manual review for loop governance RSI targets even above the threshold', () => {
    const governanceProposal = proposal({
      id: 'route-governance-rsi',
      confidence: 99,
    });
    governanceProposal.target = {
      kind: 'route_governance_policy',
      ownerModule: 'conversation',
      current: 'missing blocked outcome projection',
      suggested: 'project blocked governance outcome before execution',
      evidenceRefs: ['route:blocked', 'quality:repeated-stop'],
      requiredQuestion: 'Should this route governance policy become an enforced gate?',
      rollbackNote: 'Return to report-only route governance observation.',
      validationCommand: 'npm --prefix core-domain/conversation test -- agent-workflow-route-contract.test.ts',
      rationale: 'Repeated blocked routes need owner approval before policy changes.',
    };

    const eligibility = autoApplyEligibility(
      governanceProposal,
      policy,
      0,
      null,
      new Date('2026-01-02T12:00:00.000Z'),
    );

    expect(eligibility.snapshot()).toEqual({
      eligible: false,
      reason: 'safety_gate_requires_manual_review',
    });
  });

  it('keeps selection outcome collections isolated', () => {
    const selection = AutoApplyImprovementSelection.from({
      profile: profile([
        proposal({ id: 'eligible', confidence: 95 }),
        proposal({ id: 'low-confidence', confidence: 70 }),
      ]),
      recentImprovements: [],
      policy,
      evaluatedAt: new Date('2026-01-02T12:00:00.000Z'),
    }).selection();
    const snapshot = selection.snapshot();

    (snapshot.applied as string[]).push('mutated');
    (snapshot.skipped as string[]).push('mutated');

    expect(selection.appliedProposalIds()).toEqual(['eligible']);
    expect(selection.skippedProposalIds()).toEqual(['low-confidence']);
    expect(selection.snapshot()).toEqual({
      applied: ['eligible'],
      skipped: ['low-confidence'],
    });
  });
});
