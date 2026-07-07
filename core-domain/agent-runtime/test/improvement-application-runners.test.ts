import { describe, expect, it } from 'vitest';
import {
  AppliedImprovementPlan,
  type HarnessQualityDashboard,
  type ImprovementProposal,
  QualityProfileProposalIndex,
  type WorkflowQualityProfile,
} from '../domain/quality/index.js';
import {
  agentDefined,
  type AgentDefinition,
} from '../domain/agent-definition/index.js';
import {
  flowDeclared,
  type WorkflowDeclaration,
} from '../domain/workflow-declaration/index.js';
import type {
  AgentDefinitionRepository,
  HarnessQualityDashboardRepository,
  WorkflowDeclarationRepository,
  WorkflowQualityProfileRepository,
} from '../application/ports/outbound/repositories.js';
import {
  AppliedImprovementApplicationRunner,
  AppliedImprovementApplicationWriter,
  type AppliedImprovementOutcomeAssembly,
  type AppliedImprovementProposalRequirement,
  type AppliedImprovementTargetResolver,
} from '../application/use-cases/apply-improvement-use-case.js';
import {
  AutoApplyImprovementRunner,
  DefaultAutoApplyImprovementSelectionAssembler,
  type AutoApplyImprovementOutcomeAssembly,
  type AutoApplyImprovementSelectionAssembly,
} from '../application/use-cases/auto-apply-improvement-use-case.js';
import {
  DefaultImprovementRollbackSelectionAssembler,
  ImprovementRollbackApplicationRunner,
  ImprovementRollbackRestorationWriter,
  type ImprovementRollbackOutcomeAssembly,
  type ImprovementRollbackSelectionAssembly,
} from '../application/use-cases/rollback-improvement-use-case.js';
import {
  ImprovementProposalRunner,
} from '../application/use-cases/propose-improvement-use-case.js';
import {
  RequiredQualityProfile,
} from '../application/use-cases/quality-profile-requirement.js';
import {
  RequiredWorkflowDeclaration,
} from '../application/use-cases/workflow-declaration-requirement.js';

describe('improvement application runners', () => {
  it('applies an accepted workflow improvement through an injected writer collaborator', () => {
    const proposal = workflowSpecProposal('proposal-runner-apply');
    let profile: WorkflowQualityProfile = profileWithProposal(proposal);
    let declaration = declaredWorkflow();
    let dashboard = dashboardWithPendingProposal(proposal);
    const events: unknown[] = [];
    const repos = repositories({
      profile: () => profile,
      saveProfile: next => { profile = next; },
      declaration: () => declaration,
      saveDeclaration: next => { declaration = next; },
      dashboard: () => dashboard,
      saveDashboard: next => { dashboard = next; },
    });
    const writer = new AppliedImprovementApplicationWriter({
      profileWriter: repos.profileRepo,
      dashboardWriter: repos.dashboardRepo,
      agentWriter: repos.agentRepo,
      declarationWriter: repos.declRepo,
      eventPublisher: {
        publish: event => { events.push(event); },
      },
    });
    const runner = new AppliedImprovementApplicationRunner({
      profileCollection: repos.profileRepo,
      dashboardSource: repos.dashboardRepo,
      agentSource: repos.agentRepo,
      declarationSource: repos.declRepo,
      writer,
    });

    const outcome = runner.applyProposal(proposal.id);

    expect(outcome.appliedImprovementId).toMatch(/^applied-proposal-runner-apply-/);
    expect(declaration.spec.trigger).toBe('approval_required');
    expect(profile.proposals[0]?.status).toBe('accepted');
    expect(dashboard.recentImprovements[0]?.proposalId).toBe(proposal.id);
    expect(events).toEqual([expect.objectContaining({
      kind: 'WorkflowDeclarationImproved',
      declarationId: declaration.id,
    })]);
  });

  it('resolves improvement targets through an injected target resolver', () => {
    const proposal = workflowSpecProposal('proposal-runner-target-resolution');
    let profile: WorkflowQualityProfile = profileWithProposal(proposal);
    let declaration = declaredWorkflow();
    let dashboard = dashboardWithPendingProposal(proposal);
    const received: unknown[] = [];
    const repos = repositories({
      profile: () => profile,
      saveProfile: next => { profile = next; },
      declaration: () => declaration,
      saveDeclaration: next => { declaration = next; },
      dashboard: () => dashboard,
      saveDashboard: next => { dashboard = next; },
    });
    const writer = new AppliedImprovementApplicationWriter({
      profileWriter: repos.profileRepo,
      dashboardWriter: repos.dashboardRepo,
      agentWriter: repos.agentRepo,
      declarationWriter: repos.declRepo,
    });
    const targetResolver: AppliedImprovementTargetResolver = {
      resolve(input) {
        received.push({
          appliedIdPrefix: input.plan.appliedId().split('-').slice(0, 3).join('-'),
        });
        return {
          declaration,
          agent: undefined,
        };
      },
    };
    const runner = new AppliedImprovementApplicationRunner({
      profileCollection: repos.profileRepo,
      dashboardSource: repos.dashboardRepo,
      agentSource: repos.agentRepo,
      declarationSource: repos.declRepo,
      writer,
      targetResolver,
    });

    const outcome = runner.applyProposal(proposal.id);

    expect(outcome.appliedImprovementId).toMatch(/^applied-proposal-runner-target-resolution-/);
    expect(declaration.spec.trigger).toBe('approval_required');
    expect(received).toEqual([{
      appliedIdPrefix: 'applied-proposal-runner',
    }]);
  });

  it('requires an applied improvement proposal through an injected collaborator', () => {
    const proposal = workflowSpecProposal('proposal-runner-proposal-requirement');
    let profile: WorkflowQualityProfile = profileWithProposal(proposal);
    let declaration = declaredWorkflow();
    let dashboard = dashboardWithPendingProposal(proposal);
    const received: unknown[] = [];
    const repos = repositories({
      profile: () => profile,
      saveProfile: next => { profile = next; },
      declaration: () => declaration,
      saveDeclaration: next => { declaration = next; },
      dashboard: () => dashboard,
      saveDashboard: next => { dashboard = next; },
    });
    const writer = new AppliedImprovementApplicationWriter({
      profileWriter: repos.profileRepo,
      dashboardWriter: repos.dashboardRepo,
      agentWriter: repos.agentRepo,
      declarationWriter: repos.declRepo,
    });
    const proposalRequirement: AppliedImprovementProposalRequirement = {
      require(input) {
        received.push({
          proposalId: input.proposalId,
          profileCount: input.profiles.length,
        });
        return QualityProfileProposalIndex.from(input.profiles)
          .find(input.proposalId)
          .selection();
      },
    };
    const runner = new AppliedImprovementApplicationRunner({
      profileCollection: repos.profileRepo,
      dashboardSource: repos.dashboardRepo,
      agentSource: repos.agentRepo,
      declarationSource: repos.declRepo,
      writer,
      proposalRequirement,
    });

    const outcome = runner.applyProposal(proposal.id);

    expect(outcome.appliedImprovementId).toMatch(/^applied-proposal-runner-proposal-requirement-/);
    expect(profile.proposals[0]?.status).toBe('accepted');
    expect(received).toEqual([{
      proposalId: proposal.id,
      profileCount: 1,
    }]);
  });

  it('uses an injected clock when creating an applied improvement plan', () => {
    const proposal = workflowSpecProposal('proposal-runner-clock');
    let profile: WorkflowQualityProfile = profileWithProposal(proposal);
    let declaration = declaredWorkflow();
    let dashboard = dashboardWithPendingProposal(proposal);
    const repos = repositories({
      profile: () => profile,
      saveProfile: next => { profile = next; },
      declaration: () => declaration,
      saveDeclaration: next => { declaration = next; },
      dashboard: () => dashboard,
      saveDashboard: next => { dashboard = next; },
    });
    const writer = new AppliedImprovementApplicationWriter({
      profileWriter: repos.profileRepo,
      dashboardWriter: repos.dashboardRepo,
      agentWriter: repos.agentRepo,
      declarationWriter: repos.declRepo,
    });
    const runner = new AppliedImprovementApplicationRunner({
      profileCollection: repos.profileRepo,
      dashboardSource: repos.dashboardRepo,
      agentSource: repos.agentRepo,
      declarationSource: repos.declRepo,
      writer,
      clock: {
        now: () => new Date('2026-06-29T12:34:56.000Z'),
        nowMs: () => 0,
      },
    });

    const outcome = runner.applyProposal(proposal.id);

    expect(outcome.appliedImprovementId).toBe(
      'applied-proposal-runner-clock-1782736496000',
    );
  });

  it('assembles applied improvement outcomes through an injected collaborator', () => {
    const proposal = workflowSpecProposal('proposal-runner-apply-outcome');
    let profile: WorkflowQualityProfile = profileWithProposal(proposal);
    let declaration = declaredWorkflow();
    let dashboard = dashboardWithPendingProposal(proposal);
    const received: unknown[] = [];
    const repos = repositories({
      profile: () => profile,
      saveProfile: next => { profile = next; },
      declaration: () => declaration,
      saveDeclaration: next => { declaration = next; },
      dashboard: () => dashboard,
      saveDashboard: next => { dashboard = next; },
    });
    const writer = new AppliedImprovementApplicationWriter({
      profileWriter: repos.profileRepo,
      dashboardWriter: repos.dashboardRepo,
      agentWriter: repos.agentRepo,
      declarationWriter: repos.declRepo,
    });
    const outcomeAssembler: AppliedImprovementOutcomeAssembly = {
      assemble(input) {
        received.push({
          appliedImprovementId: input.appliedImprovementId,
        });
        return {
          appliedImprovementId: input.appliedImprovementId,
        };
      },
    };
    const runner = new AppliedImprovementApplicationRunner({
      profileCollection: repos.profileRepo,
      dashboardSource: repos.dashboardRepo,
      agentSource: repos.agentRepo,
      declarationSource: repos.declRepo,
      writer,
      outcomeAssembler,
    });

    const outcome = runner.applyProposal(proposal.id);

    expect(outcome.appliedImprovementId).toMatch(/^applied-proposal-runner-apply-outcome-/);
    expect(received).toEqual([
      {
        appliedImprovementId: outcome.appliedImprovementId,
      },
    ]);
  });

  it('restores a rollback snapshot through an injected restoration writer collaborator', () => {
    const proposal = {
      ...workflowSpecProposal('proposal-runner-rollback'),
      status: 'accepted' as const,
    };
    const originalDeclaration = declaredWorkflow();
    let declaration = flowDeclared('flow-improvement', 'planner', 'reviewer', handoffSpec(), {
      trigger: 'approval_required',
      context: 'recent_outputs',
      autoRoute: true,
    });
    let profile: WorkflowQualityProfile = profileWithProposal(proposal);
    const applied = AppliedImprovementPlan.fromAccepted({
      proposal,
      appliedAt: new Date('2026-06-29T00:00:00.000Z'),
    }).withRollback({ declarationSnapshot: originalDeclaration });
    const repos = repositories({
      profile: () => profile,
      saveProfile: next => { profile = next; },
      declaration: () => declaration,
      saveDeclaration: next => { declaration = next; },
      dashboard: () => dashboardWithAppliedImprovement(applied),
      saveDashboard: () => {},
    });
    const writer = new ImprovementRollbackRestorationWriter({
      profileWriter: repos.profileRepo,
      agentWriter: repos.agentRepo,
      declarationWriter: repos.declRepo,
    });
    const runner = new ImprovementRollbackApplicationRunner({
      dashboardSource: repos.dashboardRepo,
      profileCollection: repos.profileRepo,
      writer,
    });

    const outcome = runner.rollback(applied.id);

    expect(outcome).toEqual({ rolledBack: true });
    expect(declaration.spec.trigger).toBe('approved_event_only');
    expect(profile.proposals[0]?.status).toBe('rejected');
  });

  it('assembles rollback selection and outcome through injected collaborators', () => {
    const proposal = {
      ...workflowSpecProposal('proposal-runner-rollback-assembly'),
      status: 'accepted' as const,
    };
    const originalDeclaration = declaredWorkflow();
    let declaration = flowDeclared('flow-improvement', 'planner', 'reviewer', handoffSpec(), {
      trigger: 'approval_required',
      context: 'recent_outputs',
      autoRoute: true,
    });
    let profile: WorkflowQualityProfile = profileWithProposal(proposal);
    const applied = AppliedImprovementPlan.fromAccepted({
      proposal,
      appliedAt: new Date('2026-06-29T00:00:00.000Z'),
    }).withRollback({ declarationSnapshot: originalDeclaration });
    const received: unknown[] = [];
    const repos = repositories({
      profile: () => profile,
      saveProfile: next => { profile = next; },
      declaration: () => declaration,
      saveDeclaration: next => { declaration = next; },
      dashboard: () => dashboardWithAppliedImprovement(applied),
      saveDashboard: () => {},
    });
    const writer = new ImprovementRollbackRestorationWriter({
      profileWriter: repos.profileRepo,
      agentWriter: repos.agentRepo,
      declarationWriter: repos.declRepo,
    });
    const defaultSelectionAssembler = new DefaultImprovementRollbackSelectionAssembler();
    const selectionAssembler: ImprovementRollbackSelectionAssembly = {
      assemble(input) {
        received.push({
          stage: 'selection',
          appliedImprovementId: input.appliedImprovementId,
        });
        return defaultSelectionAssembler.assemble(input);
      },
    };
    const outcomeAssembler: ImprovementRollbackOutcomeAssembly = {
      assemble(input) {
        received.push({
          stage: 'outcome',
          rolledBack: input.rollback.rolledBack(),
        });
        return {
          rolledBack: input.rollback.rolledBack(),
        };
      },
    };
    const runner = new ImprovementRollbackApplicationRunner({
      dashboardSource: repos.dashboardRepo,
      profileCollection: repos.profileRepo,
      writer,
      selectionAssembler,
      outcomeAssembler,
    });

    const outcome = runner.rollback(applied.id);

    expect(outcome).toEqual({ rolledBack: true });
    expect(declaration.spec.trigger).toBe('approved_event_only');
    expect(received).toEqual([
      {
        stage: 'selection',
        appliedImprovementId: applied.id,
      },
      {
        stage: 'outcome',
        rolledBack: true,
      },
    ]);
  });

  it('creates improvement proposals through the proposal runner collaborator', () => {
    let profile: WorkflowQualityProfile = {
      id: 'quality-flow-improvement',
      declarationId: 'flow-improvement',
      observations: [],
      signals: [{
        metricId: 'workflow.needs_review_ratio',
        gate: 'Correctness',
        currentValue: 0.2,
        threshold: '>= 0.1',
        status: 'fail',
        trend: 'degrading',
        observationCount: 3,
      }],
      gates: [],
      proposals: [],
    };
    const repos = repositories({
      profile: () => profile,
      saveProfile: next => { profile = next; },
      declaration: () => declaredWorkflow(),
      saveDeclaration: () => {},
      dashboard: () => dashboardWithPendingProposal(workflowSpecProposal('unused')),
      saveDashboard: () => {},
    });

    const outcome = new ImprovementProposalRunner({
      profileRequirement: new RequiredQualityProfile(repos.profileRepo),
      declarationRequirement: new RequiredWorkflowDeclaration(repos.declRepo),
      profileWriter: repos.profileRepo,
    })
      .proposeForDeclaration('flow-improvement');

    expect(outcome.proposals).toHaveLength(1);
    expect(profile.proposals).toHaveLength(1);
    expect(outcome.proposals[0]?.status).toBe('pending');
  });

  it('assembles auto-apply selection and outcome through injected collaborators', () => {
    const proposal = workflowSpecProposal('proposal-runner-auto-apply');
    const profile: WorkflowQualityProfile = profileWithProposal(proposal);
    const dashboard = dashboardWithPendingProposal(proposal);
    const applied: string[] = [];
    const received: unknown[] = [];
    const defaultSelectionAssembler = new DefaultAutoApplyImprovementSelectionAssembler();
    const selectionAssembler: AutoApplyImprovementSelectionAssembly = {
      assemble(input) {
        received.push({
          stage: 'selection',
          declarationId: input.profile?.declarationId,
          hasDashboard: input.dashboard !== undefined,
        });
        return defaultSelectionAssembler.assemble(input);
      },
    };
    const outcomeAssembler: AutoApplyImprovementOutcomeAssembly = {
      assemble(input) {
        received.push({
          stage: 'outcome',
          applied: input.selection.appliedProposalIds(),
          skipped: input.selection.skippedProposalIds(),
        });
        return {
          applied: [...input.selection.appliedProposalIds()],
          skipped: [...input.selection.skippedProposalIds()],
        };
      },
    };
    const runner = new AutoApplyImprovementRunner({
      profileSource: {
        findByDeclaration: () => profile,
      },
      dashboardSource: {
        find: () => dashboard,
      },
      applyUseCase: {
        conduct: input => {
          applied.push(input.proposalId);
          return { appliedImprovementId: `applied-${input.proposalId}` };
        },
      },
      selectionAssembler,
      outcomeAssembler,
    });

    const outcome = runner.applyForDeclaration('flow-improvement');

    expect(outcome).toEqual({
      applied: [proposal.id],
      skipped: [],
    });
    expect(applied).toEqual([proposal.id]);
    expect(received).toEqual([
      {
        stage: 'selection',
        declarationId: 'flow-improvement',
        hasDashboard: true,
      },
      {
        stage: 'outcome',
        applied: [proposal.id],
        skipped: [],
      },
    ]);
  });
});

const workflowSpecProposal = (id: string): ImprovementProposal => ({
  id,
  signalIds: ['workflow.needs_review_ratio'],
  target: {
    kind: 'workflow_spec',
    declarationId: 'flow-improvement',
    field: 'trigger',
    current: 'approved_event_only',
    suggested: 'approval_required',
    rationale: 'Feedback needs explicit approval.',
  },
  confidence: 85,
  status: 'pending',
});

const profileWithProposal = (proposal: ImprovementProposal): WorkflowQualityProfile => ({
  id: 'quality-flow-improvement',
  declarationId: 'flow-improvement',
  observations: [],
  signals: [],
  gates: [],
  proposals: [proposal],
});

const declaredWorkflow = (): WorkflowDeclaration =>
  flowDeclared('flow-improvement', 'planner', 'reviewer', handoffSpec());

const handoffSpec = () => ({
  trigger: 'on output',
  content: 'selected context',
  reviewGate: 'review',
  conflictRule: 'ask operator',
});

const dashboardWithPendingProposal = (
  proposal: ImprovementProposal,
): HarnessQualityDashboard => ({
  id: 'dashboard',
  heatmap: {
    computedAt: new Date('2026-06-29T00:00:00.000Z'),
    modules: [],
    hottestModule: 'WORKFLOW',
    criticalSignals: [],
  },
  recentImprovements: [],
  pendingProposals: [proposal],
  urgentSignals: [],
  lastAssessedAt: new Date('2026-06-29T00:00:00.000Z'),
});

const dashboardWithAppliedImprovement = (
  applied: ReturnType<AppliedImprovementPlan['withRollback']>,
): HarnessQualityDashboard => ({
  ...dashboardWithPendingProposal(workflowSpecProposal('unused')),
  pendingProposals: [],
  recentImprovements: [applied],
});

const repositories = (state: {
  readonly profile: () => WorkflowQualityProfile;
  readonly saveProfile: (profile: WorkflowQualityProfile) => void;
  readonly declaration: () => WorkflowDeclaration;
  readonly saveDeclaration: (declaration: WorkflowDeclaration) => void;
  readonly dashboard: () => HarnessQualityDashboard;
  readonly saveDashboard: (dashboard: HarnessQualityDashboard) => void;
}): {
  readonly profileRepo: WorkflowQualityProfileRepository;
  readonly dashboardRepo: HarnessQualityDashboardRepository;
  readonly agentRepo: AgentDefinitionRepository;
  readonly declRepo: WorkflowDeclarationRepository;
} => ({
  profileRepo: {
    findByDeclaration: () => state.profile(),
    findAll: () => [state.profile()],
    save: state.saveProfile,
  },
  dashboardRepo: {
    find: () => state.dashboard(),
    save: state.saveDashboard,
  },
  agentRepo: {
    findById: id => agent(id),
    findByTier: () => [],
    findByBaseAgent: () => [],
    save: () => {},
  },
  declRepo: {
    findById: id => id === state.declaration().id ? state.declaration() : undefined,
    findAll: () => [state.declaration()],
    save: state.saveDeclaration,
  },
});

const agent = (id: string): AgentDefinition =>
  agentDefined(id, 'team', id, 'runtime');
