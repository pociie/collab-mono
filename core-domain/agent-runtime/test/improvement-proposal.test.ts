import { describe, expect, it } from 'vitest';
import {
  ImprovementAlreadySettledError,
  Proposal,
  improvementAccepted,
  improvementRejected,
  improvementRolledBack,
  type ImprovementProposal,
  type ImprovementTarget,
  type ProposalProfileSnapshot,
} from '../domain/quality/index.js';

type QualityGateImprovementTarget = Extract<ImprovementTarget, { kind: 'quality_gate' }>;

const target: ImprovementTarget = {
  kind: 'agent_instruction',
  agentId: 'agent-reviewer',
  appendix: 'Review evidence before suggesting edits.',
  rationale: 'Improve runtime review quality.',
};

const pendingProposal: ImprovementProposal = {
  id: 'proposal-1',
  signalIds: ['workflow.needs_review_ratio'],
  target,
  confidence: 84,
  status: 'pending',
};

describe('Proposal', () => {
  it('owns improvement proposal settlement as an aggregate transition', () => {
    const proposal = Proposal.rehydrate(pendingProposal);

    expect(proposal.settlement().snapshot()).toEqual({
      status: 'pending',
      canSettle: true,
      canApply: false,
      reasons: [],
    });

    proposal.accept();

    expect(proposal.snapshot()).toEqual({
      ...pendingProposal,
      status: 'accepted',
    });
    expect(proposal.settlement().snapshot()).toEqual({
      status: 'accepted',
      canSettle: false,
      canApply: true,
      reasons: ['Improvement proposal is already settled.'],
    });
  });

  it('rejects double settlement through the aggregate invariant', () => {
    const proposal = Proposal.rehydrate({
      ...pendingProposal,
      status: 'accepted',
    });

    expect(() => proposal.reject()).toThrow(ImprovementAlreadySettledError);
  });

  it('records application as an idempotent aggregate transition', () => {
    const pending = Proposal.rehydrate(pendingProposal);
    const accepted = Proposal.rehydrate({
      ...pendingProposal,
      id: 'proposal-already-accepted',
      status: 'accepted',
    });

    pending.markApplied();
    accepted.markApplied();

    expect(pending.snapshot()).toMatchObject({ status: 'accepted' });
    expect(accepted.snapshot()).toMatchObject({ status: 'accepted' });
  });

  it('owns signal ids and nested improvement target material', () => {
    const source: ImprovementProposal = {
      id: 'proposal-gate',
      signalIds: ['workflow.needs_review_ratio'],
      target: {
        kind: 'quality_gate',
        agentId: 'agent-reviewer',
        gate: {
          id: 'gate-1',
          kind: 'output_format',
          agentId: 'agent-reviewer',
          triggeredBy: 'workflow.needs_review_ratio',
          config: {
            schema: {
              required: ['summary'],
            },
          },
        },
        rationale: 'Improve output checks.',
      },
      confidence: 90,
      status: 'pending',
    };

    const proposal = Proposal.rehydrate(source);
    const sourceTarget = source.target as QualityGateImprovementTarget;
    source.signalIds.push('workflow.avg_prompt_runs_per_step');
    (sourceTarget.gate.config.schema as { required: string[] }).required.push('mutated');

    const snapshot = proposal.snapshot();
    snapshot.signalIds.push('workflow.avg_prompt_runs_per_step');
    const snapshotTarget = snapshot.target as QualityGateImprovementTarget;
    (snapshotTarget.gate.config.schema as { required: string[] }).required.push('snapshot-mutated');

    const nextSnapshot = proposal.snapshot();
    const nextTarget = nextSnapshot.target as QualityGateImprovementTarget;
    expect(nextSnapshot.signalIds).toEqual(['workflow.needs_review_ratio']);
    expect((nextTarget.gate.config.schema as { required: string[] }).required).toEqual(['summary']);
  });

  it('answers proposal profile as a reusable domain value object', () => {
    const proposal = Proposal.rehydrate({
      id: 'proposal-gate',
      signalIds: ['workflow.needs_review_ratio'],
      target: {
        kind: 'quality_gate',
        agentId: 'agent-reviewer',
        gate: {
          id: 'gate-1',
          kind: 'output_format',
          agentId: 'agent-reviewer',
          triggeredBy: 'workflow.needs_review_ratio',
          config: {
            schema: {
              required: ['summary'],
            },
          },
        },
        rationale: 'Improve output checks.',
      },
      confidence: 90,
      status: 'pending',
    });

    const profile = proposal.profile();
    const snapshot = profile.snapshot() as ProposalProfileMutableSnapshot;
    const targetSnapshot = snapshot.target as QualityGateImprovementTarget;

    expect(profile.id()).toBe('proposal-gate');
    expect(profile.signalIds()).toEqual(['workflow.needs_review_ratio']);
    expect(profile.signalCount()).toBe(1);
    expect(profile.targetKind()).toBe('quality_gate');
    expect(profile.confidence()).toBe(90);
    expect(profile.status()).toBe('pending');
    expect(proposal.id()).toBe(profile.id());
    expect(proposal.snapshot()).toMatchObject({
      id: profile.id(),
      confidence: profile.confidence(),
      status: profile.status(),
    });

    snapshot.signalIds.push('workflow.avg_prompt_runs_per_step');
    (targetSnapshot.gate.config.schema as { required: string[] }).required.push('mutated');

    expect(profile.signalIds()).toEqual(['workflow.needs_review_ratio']);
    const nextTarget = profile.target() as QualityGateImprovementTarget;
    expect((nextTarget.gate.config.schema as { required: string[] }).required).toEqual(['summary']);
  });

  it('keeps compatibility wrapper functions on top of the aggregate root', () => {
    expect(improvementAccepted(pendingProposal)).toMatchObject({ status: 'accepted' });
    expect(improvementRejected(pendingProposal)).toMatchObject({ status: 'rejected' });
    expect(improvementRolledBack({
      ...pendingProposal,
      status: 'accepted',
    })).toMatchObject({ status: 'rejected' });
  });
});

type ProposalProfileMutableSnapshot = ProposalProfileSnapshot & {
  signalIds: string[];
};
