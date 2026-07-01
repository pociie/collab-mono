import { describe, expect, it } from 'vitest';
import {
  createProposeImprovementUseCase,
  DefaultImprovementProposalOutcomeAssembler,
  type ImprovementProposalOutcomeAssembly,
  type ImprovementProposalProfileAssembly,
} from '../application/use-cases/propose-improvement-use-case.js';
import type {
  WorkflowDeclarationRepository,
  WorkflowQualityProfileRepository,
} from '../application/ports/outbound/repositories.js';
import type {
  QualitySignal,
  WorkflowQualityProfile,
} from '../domain/quality/index.js';
import {
  QualityProfile,
} from '../domain/quality/index.js';
import {
  flowDeclared,
  type WorkflowDeclaration,
} from '../domain/workflow-declaration/index.js';

const failingSignal = (): QualitySignal => ({
  metricId: 'workflow.needs_review_ratio',
  gate: 'Correctness',
  currentValue: 0.2,
  threshold: '>= 0.1',
  status: 'fail',
  trend: 'degrading',
  observationCount: 3,
});

const qualityProfile = (): WorkflowQualityProfile => ({
  id: 'quality-flow-improvement',
  declarationId: 'flow-improvement',
  observations: [],
  signals: [failingSignal()],
  gates: [],
  proposals: [],
});

describe('createProposeImprovementUseCase', () => {
  it('uses the QualityProfile root transition and returns newly created proposals', () => {
    let savedProfile: WorkflowQualityProfile | undefined;
    const profileRepo: WorkflowQualityProfileRepository = {
      findByDeclaration: () => savedProfile ?? qualityProfile(),
      findAll: () => savedProfile ? [savedProfile] : [qualityProfile()],
      save: profile => {
        savedProfile = profile;
      },
    };
    const declaration = flowDeclared('flow-improvement', 'planner', 'reviewer', {
      trigger: 'on output',
      content: 'selected context',
      reviewGate: 'review',
      conflictRule: 'ask operator',
    });
    const declarationRepo: WorkflowDeclarationRepository = {
      findById: () => declaration,
      findAll: () => [declaration],
      save: () => undefined,
    };

    const useCase = createProposeImprovementUseCase(profileRepo, declarationRepo);
    const first = useCase.conduct({ declarationId: 'flow-improvement' });
    const second = useCase.conduct({ declarationId: 'flow-improvement' });

    expect(first.proposals).toHaveLength(1);
    expect(first.proposals[0]).toEqual(expect.objectContaining({
      signalIds: ['workflow.needs_review_ratio'],
      status: 'pending',
      target: expect.objectContaining({ kind: 'quality_gate' }),
    }));
    expect(second.proposals).toEqual([]);
    expect(savedProfile?.proposals).toHaveLength(1);
  });

  it('fails when the quality profile or workflow declaration is missing', () => {
    const missingProfileRepo: WorkflowQualityProfileRepository = {
      findByDeclaration: () => undefined,
      findAll: () => [],
      save: () => undefined,
    };
    const declarationRepo: WorkflowDeclarationRepository = {
      findById: () => undefined,
      findAll: (): WorkflowDeclaration[] => [],
      save: () => undefined,
    };

    const useCase = createProposeImprovementUseCase(missingProfileRepo, declarationRepo);
    expect(() => useCase.conduct({ declarationId: 'flow-missing' }))
      .toThrow('QualityProfile not found: flow-missing');

    const existingProfileRepo: WorkflowQualityProfileRepository = {
      findByDeclaration: () => qualityProfile(),
      findAll: () => [qualityProfile()],
      save: () => undefined,
    };
    const useCaseWithMissingDeclaration = createProposeImprovementUseCase(
      existingProfileRepo,
      declarationRepo,
    );

    expect(() => useCaseWithMissingDeclaration.conduct({ declarationId: 'flow-missing' }))
      .toThrow('WorkflowDeclaration not found: flow-missing');
  });

  it('assembles improvement profile root and proposal outcome through injected collaborators', () => {
    const received: unknown[] = [];
    let savedProfile: WorkflowQualityProfile | undefined;
    const profileRepo: WorkflowQualityProfileRepository = {
      findByDeclaration: () => savedProfile ?? qualityProfile(),
      findAll: () => savedProfile ? [savedProfile] : [qualityProfile()],
      save: profile => {
        savedProfile = profile;
      },
    };
    const declaration = flowDeclared('flow-improvement', 'planner', 'reviewer', {
      trigger: 'on output',
      content: 'selected context',
      reviewGate: 'review',
      conflictRule: 'ask operator',
    });
    const declarationRepo: WorkflowDeclarationRepository = {
      findById: () => declaration,
      findAll: () => [declaration],
      save: () => undefined,
    };
    const profileAssembler: ImprovementProposalProfileAssembly = {
      assemble(input) {
        received.push({
          stage: 'profile',
          declarationId: input.profile.declarationId,
        });
        return QualityProfile.rehydrate(input.profile);
      },
    };
    const defaultOutcomeAssembler = new DefaultImprovementProposalOutcomeAssembler();
    const outcomeAssembler: ImprovementProposalOutcomeAssembly = {
      assemble(input) {
        const outcome = defaultOutcomeAssembler.assemble(input);
        received.push({
          stage: 'outcome',
          proposalCount: outcome.proposals.length,
        });
        return outcome;
      },
    };

    const outcome = createProposeImprovementUseCase(profileRepo, declarationRepo, {
      profileAssembler,
      outcomeAssembler,
    }).conduct({ declarationId: 'flow-improvement' });

    expect(outcome.proposals).toHaveLength(1);
    expect(savedProfile?.proposals).toHaveLength(1);
    expect(received).toEqual([
      {
        stage: 'profile',
        declarationId: 'flow-improvement',
      },
      {
        stage: 'outcome',
        proposalCount: 1,
      },
    ]);
  });
});
