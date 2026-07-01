import { describe, expect, it } from 'vitest';
import type { ApplyImprovement } from '../application/ports/inbound/apply-improvement.js';
import type {
  HarnessQualityDashboardRepository,
  WorkflowQualityProfileRepository,
} from '../application/ports/outbound/repositories.js';
import {
  AutoApplyImprovementRunner,
  createAutoApplyImprovementUseCase,
} from '../application/use-cases/auto-apply-improvement-use-case.js';
import {
  AutoApplyImprovementSelection,
  type ImprovementProposal,
  type WorkflowQualityProfile,
} from '../domain/quality/index.js';

describe('AutoApplyImprovementRunner', () => {
  it('delegates selected proposal applications to the apply improvement port', () => {
    const appliedProposalIds: string[] = [];
    const applyUseCase: ApplyImprovement = {
      conduct({ proposalId }) {
        appliedProposalIds.push(proposalId);
        return { appliedImprovementId: `applied-${proposalId}` };
      },
    };
    const runner = new AutoApplyImprovementRunner({
      profileSource: profileRepositoryWith([
        proposal({ id: 'eligible', confidence: 95 }),
        proposal({ id: 'low-confidence', confidence: 70 }),
      ]),
      dashboardSource: emptyDashboardRepository(),
      applyUseCase,
    });

    const outcome = runner.applyForDeclaration('flow-auto');

    expect(outcome).toEqual({
      applied: ['eligible'],
      skipped: ['low-confidence'],
    });
    expect(appliedProposalIds).toEqual(['eligible']);
  });

  it('returns an empty outcome when the quality profile is missing', () => {
    const applyUseCase: ApplyImprovement = {
      conduct() {
        throw new Error('apply should not be called');
      },
    };
    const runner = new AutoApplyImprovementRunner({
      profileSource: {
        findByDeclaration: () => undefined,
      },
      dashboardSource: emptyDashboardRepository(),
      applyUseCase,
    });

    expect(runner.applyForDeclaration('missing-flow')).toEqual({
      applied: [],
      skipped: [],
    });
  });

  it('passes the injected runtime clock time into the auto-apply selection collaborator', () => {
    const evaluatedAt = new Date('2026-01-02T12:00:00.000Z');
    const received: Date[] = [];
    const applyUseCase: ApplyImprovement = {
      conduct() {
        return { appliedImprovementId: 'unused' };
      },
    };
    const runner = new AutoApplyImprovementRunner({
      profileSource: profileRepositoryWith([
        proposal({ id: 'low-confidence', confidence: 70 }),
      ]),
      dashboardSource: emptyDashboardRepository(),
      applyUseCase,
      clock: {
        now: () => evaluatedAt,
        nowMs: () => evaluatedAt.getTime(),
      },
      selectionAssembler: {
        assemble(input) {
          received.push(input.evaluatedAt);
          return AutoApplyImprovementSelection.fromOptionalProfile({
            profile: input.profile,
            recentImprovements: [],
            policy: input.policy,
            evaluatedAt: input.evaluatedAt,
          });
        },
      },
    });

    expect(runner.applyForDeclaration('flow-auto')).toEqual({
      applied: [],
      skipped: ['low-confidence'],
    });
    expect(received).toEqual([evaluatedAt]);
  });

  it('lets the public factory use a composition-provided apply improvement port', async () => {
    const appliedProposalIds: string[] = [];
    const useCase = createAutoApplyImprovementUseCase(
      profileRepositoryWith([
        proposal({ id: 'factory-eligible', confidence: 95 }),
      ]),
      emptyDashboardRepository(),
      {
        findById: () => undefined,
        findByTier: () => [],
        findByBaseAgent: () => [],
        save: () => {},
      },
      {
        findById: () => undefined,
        findAll: () => [],
        save: () => {},
      },
      undefined,
      {
        applyUseCase: {
          conduct({ proposalId }) {
            appliedProposalIds.push(proposalId);
            return { appliedImprovementId: `applied-${proposalId}` };
          },
        },
      },
    );

    await expect(useCase.conduct({ declarationId: 'flow-auto' })).resolves.toEqual({
      applied: ['factory-eligible'],
      skipped: [],
    });
    expect(appliedProposalIds).toEqual(['factory-eligible']);
  });
});

const profileRepositoryWith = (
  proposals: readonly ImprovementProposal[],
): WorkflowQualityProfileRepository => ({
  findByDeclaration: declarationId => profile(declarationId, proposals),
  findAll: () => [profile('flow-auto', proposals)],
  save: () => {},
});

const emptyDashboardRepository = (): HarnessQualityDashboardRepository => ({
  find: () => undefined,
  save: () => {},
});

const profile = (
  declarationId: string,
  proposals: readonly ImprovementProposal[],
): WorkflowQualityProfile => ({
  id: `quality-${declarationId}`,
  declarationId,
  observations: [],
  signals: [],
  gates: [],
  proposals: [...proposals],
});

const proposal = (input: {
  readonly id: string;
  readonly confidence: number;
}): ImprovementProposal => ({
  id: input.id,
  signalIds: ['workflow.avg_prompt_runs_per_step'],
  target: {
    kind: 'agent_instruction',
    agentId: 'agent-1',
    appendix: 'Prefer compact evidence.',
    rationale: 'Repeated observations.',
  },
  confidence: input.confidence,
  status: 'pending',
});
