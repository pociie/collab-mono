import { describe, expect, it } from 'vitest';
import {
  ImprovementProposalIdentity,
  QualityProfile,
  QualityProfileAssessmentBasis,
  QualityProfileProposalIndex,
  WorkflowQualityProfilePresence,
  type ImprovementProposal,
  type ImprovementTarget,
  type QualityGate,
  type QualitySignal,
  type WorkflowQualityProfile,
} from '../domain/quality/index.js';
import type {
  WorkflowObservation,
} from '../domain/quality/workflow-observation.js';
import type {
  HarnessMetricConfig,
} from '../domain/preset/index.js';
import {
  flowDeclared,
} from '../domain/workflow-declaration/index.js';

type QualityGateImprovementTarget = Extract<ImprovementTarget, { kind: 'quality_gate' }>;

const metric: HarnessMetricConfig = {
  id: 'workflow.needs_review_ratio',
  gate: 'Correctness',
  mod: 'WORKFLOW',
  label: 'needs review ratio',
  defaultWarnThreshold: '≥ 0.1',
  enabled: true,
};

const observation = (id: string): WorkflowObservation => ({
  runId: id,
  declarationId: 'flow-quality-profile',
  capturedAt: new Date('2026-06-30T00:00:00.000Z'),
  spans: {
    agentTurns: 1,
    toolCalls: 1,
    failedToolCalls: 0,
    handoffs: 0,
    guardrailRejections: 1,
    totalTokens: 100,
    durationMs: 10,
    reasoningSteps: 1,
  },
  outcome: 'completed',
});

const profile = (): WorkflowQualityProfile => ({
  id: 'quality-flow-quality-profile',
  declarationId: 'flow-quality-profile',
  observations: [],
  signals: [],
  gates: [],
  proposals: [],
});

describe('QualityProfile', () => {
  it('requires a quality profile as domain material before quality collaboration', () => {
    const selectedProfile = profile();
    selectedProfile.observations = [observation('run-existing')];
    const presence = WorkflowQualityProfilePresence.from({
      declarationId: selectedProfile.declarationId,
      profile: selectedProfile,
    });
    const selected = presence.profile();

    (selected as unknown as {
      observations: Array<{ spans: { agentTurns: number } }>;
    }).observations[0]!.spans.agentTurns = 99;

    expect(presence.profile().observations[0]?.spans.agentTurns).toBe(1);
    expect(() => WorkflowQualityProfilePresence.from({
      declarationId: 'missing-profile',
    }).profile()).toThrow('QualityProfile not found: missing-profile');
  });

  it('starts an empty profile through the aggregate root', () => {
    const root = QualityProfile.start({
      id: 'quality-start',
      declarationId: 'flow-start',
    });

    expect(root.snapshot()).toEqual({
      id: 'quality-start',
      declarationId: 'flow-start',
      observations: [],
      signals: [],
      gates: [],
      proposals: [],
    });
    expect(root.assessment().snapshot()).toEqual({
      hasBlockingSignals: false,
      isImprovable: false,
      blockingSignalIds: [],
      pendingProposalIds: [],
    });
  });

  it('prepares the declaration profile for observation through the aggregate root', () => {
    const fresh = QualityProfile.forDeclaration({
      declarationId: 'flow-observed',
    });
    const existing = QualityProfile.forDeclaration({
      declarationId: 'flow-quality-profile',
      profile: {
        ...profile(),
        observations: [observation('run-existing')],
      },
    });

    expect(fresh.snapshot()).toEqual({
      id: 'qp-flow-observed',
      declarationId: 'flow-observed',
      observations: [],
      signals: [],
      gates: [],
      proposals: [],
    });
    expect(existing.observationHistory().runIds()).toEqual(['run-existing']);
  });

  it('owns observation window, signal assessment, and state reads', () => {
    const root = QualityProfile.rehydrate(profile());

    for (let index = 0; index < 25; index += 1) {
      root.recordObservation(observation(`run-${index}`));
    }

    root.assess([metric]);

    expect(root.snapshot().observations).toHaveLength(20);
    expect(root.snapshot().observations[0]?.runId).toBe('run-5');
    expect(root.snapshot().signals).toEqual([
      expect.objectContaining({
        metricId: 'workflow.needs_review_ratio',
        status: 'fail',
        observationCount: 20,
      }),
    ]);
    const assessment = root.assessment();
    const assessmentSnapshot = assessment.snapshot();

    expect(assessmentSnapshot).toEqual({
      hasBlockingSignals: true,
      isImprovable: false,
      blockingSignalIds: ['workflow.needs_review_ratio'],
      pendingProposalIds: [],
    });
    (assessmentSnapshot.blockingSignalIds as string[]).push('mutated');

    expect(assessment.blockingSignalIds()).toEqual(['workflow.needs_review_ratio']);
    expect(root.state().snapshot()).toEqual(assessment.snapshot());
  });

  it('answers assessment basis through reusable signal and proposal materials', () => {
    const signal: QualitySignal = {
      metricId: 'workflow.needs_review_ratio',
      gate: 'Correctness',
      currentValue: 0.4,
      threshold: '≥ 0.1',
      status: 'fail',
      trend: 'degrading',
      observationCount: 3,
    };
    const pendingProposal: ImprovementProposal = {
      id: 'proposal-assessment-basis-pending',
      signalIds: ['workflow.needs_review_ratio'],
      target: {
        kind: 'agent_instruction',
        agentId: 'agent-reviewer',
        appendix: 'Prefer compact evidence.',
        rationale: 'Repeated review.',
      },
      confidence: 90,
      status: 'pending',
    };
    const acceptedProposal: ImprovementProposal = {
      ...pendingProposal,
      id: 'proposal-assessment-basis-accepted',
      status: 'accepted',
    };

    const basis = QualityProfileAssessmentBasis.from({
      signals: [signal],
      proposals: [pendingProposal, acceptedProposal],
    });
    const snapshot = basis.snapshot() as QualityProfileAssessmentBasisMutableSnapshot;

    expect(basis.hasBlockingSignals()).toBe(true);
    expect(basis.isImprovable()).toBe(true);
    expect(basis.blockingSignalIds()).toEqual(['workflow.needs_review_ratio']);
    expect(basis.pendingProposalIds()).toEqual(['proposal-assessment-basis-pending']);
    expect(snapshot).toMatchObject({
      blockingSignalIds: ['workflow.needs_review_ratio'],
      pendingProposalIds: ['proposal-assessment-basis-pending'],
      signalReview: {
        failingMetricIds: ['workflow.needs_review_ratio'],
      },
      settleableProposals: {
        proposalIds: ['proposal-assessment-basis-pending'],
      },
    });

    snapshot.signalReview.failingMetricIds.push('workflow.context_budget_warning_rate');
    snapshot.settleableProposals.proposalIds.push('mutated-proposal');
    snapshot.settleableProposals.proposals[0]?.signalIds.push('workflow.avg_prompt_runs_per_step');

    expect(basis.blockingSignalIds()).toEqual(['workflow.needs_review_ratio']);
    expect(basis.pendingProposalIds()).toEqual(['proposal-assessment-basis-pending']);
    expect(basis.snapshot().settleableProposals.proposals[0]?.signalIds)
      .toEqual(['workflow.needs_review_ratio']);
  });

  it('answers observation history as a reusable domain value object', () => {
    const root = QualityProfile.rehydrate(profile());
    root.recordObservation(observation('run-1'));
    root.recordObservation({
      ...observation('run-error'),
      capturedAt: new Date('2026-06-30T00:01:00.000Z'),
      outcome: 'error',
      context: {
        loadedContextCount: 1,
        handoffPackageCount: 0,
        missingHandoffPackageCount: 1,
        continuationStateLoadedCount: 0,
        handoffPackageCreatedCount: 0,
        staleContextRejectedCount: 0,
        reusedContextRefCount: 0,
        rejectedApproachAvoidedCount: 0,
        handoffRevisionCount: 0,
        evidenceGateMissingCount: 1,
        operatorInterventionCount: 0,
        handoffContextKinds: ['workspace_file'],
        overBudgetWarnings: 0,
      },
    });

    const history = root.observationHistory();
    const snapshot = history.snapshot() as QualityProfileObservationHistoryMutableSnapshot;
    const observations = history.observations() as QualityProfileObservationHistoryMutableSnapshot['observations'];

    expect(history.observationCount()).toBe(2);
    expect(history.runIds()).toEqual(['run-1', 'run-error']);
    expect(history.latestRunId()).toBe('run-error');
    expect(history.latestCapturedAt()?.toISOString()).toBe('2026-06-30T00:01:00.000Z');
    expect(history.completedCount()).toBe(1);
    expect(history.errorCount()).toBe(1);
    expect(snapshot).toMatchObject({
      observationCount: 2,
      runIds: ['run-1', 'run-error'],
      latestRunId: 'run-error',
      completedCount: 1,
      errorCount: 1,
    });

    snapshot.runIds.push('mutated');
    snapshot.latestCapturedAt?.setUTCFullYear(2031);
    snapshot.observations[1].context?.handoffContextKinds.push('mutated');
    observations[1].context?.handoffContextKinds.push('projected-mutated');

    expect(history.runIds()).toEqual(['run-1', 'run-error']);
    expect(history.latestCapturedAt()?.toISOString()).toBe('2026-06-30T00:01:00.000Z');
    expect(history.observations()[1]?.context?.handoffContextKinds).toEqual(['workspace_file']);
    expect(root.observationsSnapshot()[1]?.context?.handoffContextKinds).toEqual(['workspace_file']);
    expect(root.snapshot().observations[1]?.context?.handoffContextKinds).toEqual(['workspace_file']);
  });

  it('answers quality signals as a reusable domain value object', () => {
    const root = QualityProfile.rehydrate({
      ...profile(),
      signals: [{
        metricId: 'workflow.needs_review_ratio',
        gate: 'Correctness',
        currentValue: 0.4,
        threshold: '≥ 0.1',
        status: 'fail',
        trend: 'degrading',
        observationCount: 3,
      }, {
        metricId: 'workflow.avg_prompt_runs_per_step',
        gate: 'Harness Behavior',
        currentValue: 1.2,
        threshold: '≥ 1',
        status: 'warn',
        trend: 'stable',
        observationCount: 3,
      }, {
        metricId: 'workflow.feedback_resolution_rate',
        gate: 'Safety',
        currentValue: 1,
        threshold: '≥ 0.8',
        status: 'pass',
        trend: 'improving',
        observationCount: 3,
      }],
    });

    const review = root.signalReview();
    const snapshot = review.snapshot() as QualityProfileSignalReviewMutableSnapshot;
    const signals = review.signals() as QualityProfileSignalReviewMutableSnapshot['signals'];

    expect(review.signalCount()).toBe(3);
    expect(review.metricIds()).toEqual([
      'workflow.needs_review_ratio',
      'workflow.avg_prompt_runs_per_step',
      'workflow.feedback_resolution_rate',
    ]);
    expect(review.failingMetricIds()).toEqual(['workflow.needs_review_ratio']);
    expect(review.warningMetricIds()).toEqual(['workflow.avg_prompt_runs_per_step']);
    expect(review.passingMetricIds()).toEqual(['workflow.feedback_resolution_rate']);
    expect(snapshot).toMatchObject({
      signalCount: 3,
      metricIds: [
        'workflow.needs_review_ratio',
        'workflow.avg_prompt_runs_per_step',
        'workflow.feedback_resolution_rate',
      ],
      failingMetricIds: ['workflow.needs_review_ratio'],
      warningMetricIds: ['workflow.avg_prompt_runs_per_step'],
      passingMetricIds: ['workflow.feedback_resolution_rate'],
    });

    snapshot.signals[0].status = 'pass';
    snapshot.metricIds.push('workflow.context_budget_warning_rate');
    snapshot.failingMetricIds.push('workflow.context_budget_warning_rate');
    signals[0].status = 'pass';

    expect(review.failingMetricIds()).toEqual(['workflow.needs_review_ratio']);
    expect(review.signals()[0]?.status).toBe('fail');
    expect(root.signalsSnapshot()[0]?.status).toBe('fail');
    expect(root.snapshot().signals[0]?.status).toBe('fail');
  });

  it('answers quality gates as a reusable domain value object', () => {
    const root = QualityProfile.rehydrate(profile());
    root.addGate({
      id: 'gate-output',
      kind: 'output_format',
      agentId: 'agent-reviewer',
      triggeredBy: 'workflow.needs_review_ratio',
      config: {
        schema: {
          required: ['summary'],
        },
      },
    });
    root.addGate({
      id: 'gate-token',
      kind: 'token_budget',
      agentId: 'agent-planner',
      triggeredBy: 'workflow.no_adjustment_step_ratio',
      config: {
        budget: 4000,
      },
    });

    const review = root.gateReview();
    const snapshot = review.snapshot() as QualityProfileGateReviewMutableSnapshot;
    const gates = review.gates() as QualityProfileGateReviewMutableSnapshot['gates'];

    expect(review.gateCount()).toBe(2);
    expect(review.gateIds()).toEqual(['gate-output', 'gate-token']);
    expect(review.gateKinds()).toEqual(['output_format', 'token_budget']);
    expect(review.triggeredMetricIds()).toEqual([
      'workflow.needs_review_ratio',
      'workflow.no_adjustment_step_ratio',
    ]);
    expect(snapshot).toMatchObject({
      gateCount: 2,
      gateIds: ['gate-output', 'gate-token'],
      gateKinds: ['output_format', 'token_budget'],
      triggeredMetricIds: [
        'workflow.needs_review_ratio',
        'workflow.no_adjustment_step_ratio',
      ],
    });

    (snapshot.gates[0].config.schema as { required: string[] }).required.push('mutated');
    snapshot.gateIds.push('mutated-gate');
    snapshot.gateKinds.push('scope_boundary');
    gates[0].config.schema = {
      required: ['projected-mutated'],
    };

    expect((review.gates()[0]?.config.schema as { required: string[] }).required).toEqual(['summary']);
    expect(review.gateIds()).toEqual(['gate-output', 'gate-token']);
    expect(review.gateKinds()).toEqual(['output_format', 'token_budget']);
    expect((root.gatesSnapshot()[0]?.config.schema as { required: string[] }).required).toEqual(['summary']);
    expect((root.snapshot().gates[0]?.config.schema as { required: string[] }).required).toEqual(['summary']);
  });

  it('proposes improvements once per pending signal and exposes pending state as a value object', () => {
    const root = QualityProfile.rehydrate(profile());
    root.recordObservation(observation('run-1'));
    root.assess([metric]);

    const declaration = flowDeclared('flow-quality-profile', 'planner', 'reviewer', {
      trigger: 'on output',
      content: 'selected context',
      reviewGate: 'review',
      conflictRule: 'ask operator',
    });

    root.proposeImprovements(declaration);
    root.proposeImprovements(declaration);

    const snapshot = root.snapshot();
    expect(snapshot.proposals).toHaveLength(1);
    expect(snapshot.proposals[0]?.id).toBe(ImprovementProposalIdentity.from({
      declarationId: declaration.id,
      metricId: 'workflow.needs_review_ratio',
      target: snapshot.proposals[0]!.target,
    }).id());
    expect(snapshot.proposals[0]).toEqual(expect.objectContaining({
      signalIds: ['workflow.needs_review_ratio'],
      status: 'pending',
      target: expect.objectContaining({ kind: 'quality_gate' }),
    }));
    expect(root.assessment().snapshot()).toMatchObject({
      isImprovable: true,
      pendingProposalIds: [snapshot.proposals[0]?.id],
    });
    expect(root.state().snapshot()).toMatchObject(root.assessment().snapshot());
  });

  it('owns accepted observations, gates, and proposals', () => {
    const root = QualityProfile.rehydrate(profile());
    const sourceObservation = observation('run-owned');
    const gate = {
      id: 'gate-1',
      kind: 'output_format' as const,
      agentId: 'agent-reviewer',
      triggeredBy: 'workflow.needs_review_ratio' as const,
      config: {
        schema: {
          required: ['summary'],
        },
      },
    };
    const proposal: ImprovementProposal = {
      id: 'proposal-1',
      signalIds: ['workflow.needs_review_ratio'],
      target: {
        kind: 'quality_gate',
        agentId: 'agent-reviewer',
        gate,
        rationale: 'Improve output checks.',
      },
      confidence: 90,
      status: 'pending',
    };
    const observedWithContext: WorkflowObservation = {
      ...sourceObservation,
      context: {
        loadedContextCount: 1,
        handoffPackageCount: 1,
        missingHandoffPackageCount: 0,
        continuationStateLoadedCount: 0,
        handoffPackageCreatedCount: 0,
        staleContextRejectedCount: 0,
        reusedContextRefCount: 0,
        rejectedApproachAvoidedCount: 0,
        handoffRevisionCount: 0,
        evidenceGateMissingCount: 0,
        operatorInterventionCount: 0,
        handoffContextKinds: ['workspace_file'],
        overBudgetWarnings: 0,
      },
      policy: {
        runtimeHookBlocks: 0,
        runtimeHookWarnings: 0,
        approvalDecisionCount: 1,
        requiredApprovals: ['workspace_edit'],
        blockedCapabilities: [],
        selectedAgentIds: ['agent-reviewer'],
      },
    };

    root.recordObservation(observedWithContext);
    root.addGate(gate);
    root.addProposal(proposal);

    (observedWithContext.context?.handoffContextKinds as string[]).push('mutated');
    (observedWithContext.policy?.requiredApprovals as string[]).push('mutated');
    (gate.config.schema as { required: string[] }).required.push('mutated');
    proposal.signalIds.push('workflow.avg_prompt_runs_per_step');
    const proposalTarget = proposal.target as QualityGateImprovementTarget;
    (proposalTarget.gate.config.schema as { required: string[] }).required.push('proposal-mutated');

    const snapshot = root.snapshot();
    (snapshot.observations[0]?.context?.handoffContextKinds as string[]).push('snapshot-mutated');
    (snapshot.observations[0]?.policy?.requiredApprovals as string[]).push('snapshot-mutated');
    (snapshot.gates[0]?.config.schema as { required: string[] }).required.push('snapshot-mutated');
    snapshot.proposals[0]?.signalIds.push('workflow.avg_prompt_runs_per_step');
    const snapshotTarget = snapshot.proposals[0]?.target as QualityGateImprovementTarget | undefined;
    (snapshotTarget?.gate.config.schema as { required: string[] }).required.push('snapshot-mutated');

    const nextSnapshot = root.snapshot();
    const nextTarget = nextSnapshot.proposals[0]?.target as QualityGateImprovementTarget | undefined;
    expect(nextSnapshot.observations[0]?.context?.handoffContextKinds).toEqual(['workspace_file']);
    expect(nextSnapshot.observations[0]?.policy?.requiredApprovals).toEqual(['workspace_edit']);
    expect((nextSnapshot.gates[0]?.config.schema as { required: string[] }).required).toEqual(['summary']);
    expect(nextSnapshot.proposals[0]?.signalIds).toEqual(['workflow.needs_review_ratio']);
    expect((nextTarget?.gate.config.schema as { required: string[] }).required).toEqual(['summary']);
  });

  it('selects proposals and reports proposal changes as domain value objects', () => {
    const root = QualityProfile.rehydrate(profile());
    const gate = {
      id: 'gate-selection',
      kind: 'output_format' as const,
      agentId: 'agent-reviewer',
      triggeredBy: 'workflow.needs_review_ratio' as const,
      config: {
        schema: {
          required: ['summary'],
        },
      },
    };
    const existingProposal: ImprovementProposal = {
      id: 'proposal-existing',
      signalIds: ['workflow.needs_review_ratio'],
      target: {
        kind: 'quality_gate',
        agentId: 'agent-reviewer',
        gate,
        rationale: 'Improve output checks.',
      },
      confidence: 90,
      status: 'pending',
    };
    const createdProposal: ImprovementProposal = {
      ...existingProposal,
      id: 'proposal-created',
      signalIds: ['workflow.avg_prompt_runs_per_step'],
    };

    root.addProposal(existingProposal);
    const previous = root.snapshot();
    root.addProposal(createdProposal);

    const selection = root.proposalSelection('proposal-created');
    expect(selection.containsProposal()).toBe(true);
    expect(selection.snapshot()).toMatchObject({
      profileId: 'quality-flow-quality-profile',
      declarationId: 'flow-quality-profile',
      proposalId: 'proposal-created',
      containsProposal: true,
    });

    selection.proposal().signalIds.push('workflow.needs_review_ratio');
    const selectionSnapshot = selection.snapshot();
    selectionSnapshot.proposal?.signalIds.push('workflow.needs_review_ratio');

    expect(selection.proposal().signalIds).toEqual(['workflow.avg_prompt_runs_per_step']);
    expect(root.proposalSelection('missing-proposal').containsProposal()).toBe(false);

    const changes = root.proposalChangesSince(previous);
    const created = changes.createdProposals();
    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({
      id: 'proposal-created',
      signalIds: ['workflow.avg_prompt_runs_per_step'],
    });

    created[0]?.signalIds.push('workflow.needs_review_ratio');
    const changesSnapshot = changes.snapshot();
    changesSnapshot.createdProposals[0]?.signalIds.push('workflow.needs_review_ratio');

    expect(changes.createdProposals()[0]?.signalIds).toEqual(['workflow.avg_prompt_runs_per_step']);
    expect(root.snapshot().proposals.find(candidate => candidate.id === 'proposal-created')?.signalIds)
      .toEqual(['workflow.avg_prompt_runs_per_step']);
  });

  it('finds proposal ownership across profiles through a proposal index value object', () => {
    const first = QualityProfile.rehydrate({
      ...profile(),
      id: 'quality-first',
      declarationId: 'flow-first',
    });
    const second = QualityProfile.rehydrate({
      ...profile(),
      id: 'quality-second',
      declarationId: 'flow-second',
    });
    const proposal: ImprovementProposal = {
      id: 'proposal-indexed',
      signalIds: ['workflow.needs_review_ratio'],
      target: {
        kind: 'agent_instruction',
        agentId: 'agent-reviewer',
        appendix: 'Prefer compact evidence.',
        rationale: 'Repeated review.',
      },
      confidence: 90,
      status: 'pending',
    };

    second.addProposal(proposal);
    const index = QualityProfileProposalIndex.from([
      first.snapshot(),
      second.snapshot(),
    ]);

    const search = index.find('proposal-indexed');
    expect(search.containsProposal()).toBe(true);
    expect(search.snapshot()).toMatchObject({
      proposalId: 'proposal-indexed',
      containsProposal: true,
      selection: expect.objectContaining({
        profileId: 'quality-second',
        declarationId: 'flow-second',
      }),
    });

    search.profile().proposals[0]?.signalIds.push('workflow.avg_prompt_runs_per_step');
    search.proposal().signalIds.push('workflow.avg_prompt_runs_per_step');

    expect(search.profile().proposals[0]?.signalIds).toEqual(['workflow.needs_review_ratio']);
    expect(search.proposal().signalIds).toEqual(['workflow.needs_review_ratio']);
    expect(index.find('missing-proposal').containsProposal()).toBe(false);
    expect(() => index.find('missing-proposal').selection())
      .toThrow('Proposal not found: missing-proposal');
  });

  it('exposes settleable improvement proposals as an isolated read value object', () => {
    const root = QualityProfile.rehydrate(profile());
    const pendingProposal: ImprovementProposal = {
      id: 'proposal-pending',
      signalIds: ['workflow.needs_review_ratio'],
      target: {
        kind: 'agent_instruction',
        agentId: 'agent-reviewer',
        appendix: 'Prefer compact evidence.',
        rationale: 'Repeated review.',
      },
      confidence: 90,
      status: 'pending',
    };
    const acceptedProposal: ImprovementProposal = {
      ...pendingProposal,
      id: 'proposal-accepted',
      status: 'accepted',
    };

    root.addProposal(pendingProposal);
    root.addProposal(acceptedProposal);

    const settleable = root.settleableProposals();
    expect(settleable.isEmpty()).toBe(false);
    expect(settleable.includesSignal('workflow.needs_review_ratio')).toBe(true);
    expect(settleable.includesSignal('workflow.avg_prompt_runs_per_step')).toBe(false);
    expect(settleable.proposalIds()).toEqual(['proposal-pending']);
    expect(settleable.snapshot()).toMatchObject({
      proposalIds: ['proposal-pending'],
      proposals: [expect.objectContaining({ id: 'proposal-pending' })],
    });

    settleable.proposals()[0]?.signalIds.push('workflow.avg_prompt_runs_per_step');
    const snapshot = settleable.snapshot();
    snapshot.proposals[0]?.signalIds.push('workflow.avg_prompt_runs_per_step');

    expect(settleable.proposals()[0]?.signalIds).toEqual(['workflow.needs_review_ratio']);
    expect(root.snapshot().proposals.find(candidate => candidate.id === 'proposal-pending')?.signalIds)
      .toEqual(['workflow.needs_review_ratio']);
  });

  it('answers improvement proposal inventory as a reusable domain value object', () => {
    const root = QualityProfile.rehydrate(profile());
    const pendingProposal: ImprovementProposal = {
      id: 'proposal-inventory-pending',
      signalIds: ['workflow.needs_review_ratio'],
      target: {
        kind: 'agent_instruction',
        agentId: 'agent-reviewer',
        appendix: 'Prefer compact evidence.',
        rationale: 'Repeated review.',
      },
      confidence: 90,
      status: 'pending',
    };
    const acceptedProposal: ImprovementProposal = {
      ...pendingProposal,
      id: 'proposal-inventory-accepted',
      status: 'accepted',
    };
    const rejectedProposal: ImprovementProposal = {
      ...pendingProposal,
      id: 'proposal-inventory-rejected',
      status: 'rejected',
    };

    root.addProposal(pendingProposal);
    root.addProposal(acceptedProposal);
    root.addProposal(rejectedProposal);

    const inventory = root.proposalInventory();
    const snapshot = inventory.snapshot() as QualityProfileProposalInventoryMutableSnapshot;
    const proposals = inventory.proposals() as QualityProfileProposalInventoryMutableSnapshot['proposals'];

    expect(inventory.proposalCount()).toBe(3);
    expect(inventory.proposalIds()).toEqual([
      'proposal-inventory-pending',
      'proposal-inventory-accepted',
      'proposal-inventory-rejected',
    ]);
    expect(inventory.pendingProposalIds()).toEqual(['proposal-inventory-pending']);
    expect(inventory.acceptedProposalIds()).toEqual(['proposal-inventory-accepted']);
    expect(inventory.rejectedProposalIds()).toEqual(['proposal-inventory-rejected']);
    expect(snapshot).toMatchObject({
      proposalCount: 3,
      proposalIds: [
        'proposal-inventory-pending',
        'proposal-inventory-accepted',
        'proposal-inventory-rejected',
      ],
      pendingProposalIds: ['proposal-inventory-pending'],
      acceptedProposalIds: ['proposal-inventory-accepted'],
      rejectedProposalIds: ['proposal-inventory-rejected'],
    });

    snapshot.proposals[0]?.signalIds.push('workflow.avg_prompt_runs_per_step');
    snapshot.proposalIds.push('mutated-proposal');
    snapshot.pendingProposalIds.push('mutated-pending');
    proposals[1]?.signalIds.push('workflow.avg_prompt_runs_per_step');

    expect(inventory.proposalIds()).toEqual([
      'proposal-inventory-pending',
      'proposal-inventory-accepted',
      'proposal-inventory-rejected',
    ]);
    expect(inventory.pendingProposalIds()).toEqual(['proposal-inventory-pending']);
    expect(inventory.proposals()[0]?.signalIds).toEqual(['workflow.needs_review_ratio']);
    expect(inventory.proposals()[1]?.signalIds).toEqual(['workflow.needs_review_ratio']);
    expect(root.proposalsSnapshot()[0]?.signalIds).toEqual(['workflow.needs_review_ratio']);
    expect(root.snapshot().proposals[1]?.signalIds).toEqual(['workflow.needs_review_ratio']);
  });

  it('owns accepted improvement proposal reads after applying an improvement', () => {
    const root = QualityProfile.rehydrate(profile());
    const proposal: ImprovementProposal = {
      id: 'proposal-apply',
      signalIds: ['workflow.needs_review_ratio'],
      target: {
        kind: 'agent_instruction',
        agentId: 'agent-reviewer',
        appendix: 'Prefer compact evidence.',
        rationale: 'Repeated review.',
      },
      confidence: 90,
      status: 'pending',
    };

    root.addProposal(proposal);
    expect(root.acceptedImprovement('proposal-apply').isAccepted()).toBe(false);

    root.acceptImprovement('proposal-apply');

    const accepted = root.acceptedImprovement('proposal-apply');
    const acceptedProfile = accepted.proposalProfile();
    expect(accepted.isAccepted()).toBe(true);
    expect(acceptedProfile.id()).toBe('proposal-apply');
    expect(acceptedProfile.status()).toBe('accepted');
    expect(acceptedProfile.signalIds()).toEqual(['workflow.needs_review_ratio']);
    expect(acceptedProfile.targetKind()).toBe('agent_instruction');
    expect(accepted.snapshot()).toMatchObject({
      proposalId: 'proposal-apply',
      isAccepted: true,
      proposal: expect.objectContaining({ status: 'accepted' }),
    });

    accepted.proposal().signalIds.push('workflow.avg_prompt_runs_per_step');
    const snapshot = accepted.snapshot();
    snapshot.proposal?.signalIds.push('workflow.avg_prompt_runs_per_step');

    expect(accepted.proposal().signalIds).toEqual(['workflow.needs_review_ratio']);
    expect(acceptedProfile.signalIds()).toEqual(['workflow.needs_review_ratio']);
    expect(root.snapshot().proposals.find(candidate => candidate.id === 'proposal-apply')?.signalIds)
      .toEqual(['workflow.needs_review_ratio']);
  });

  it('owns improvement rollback settlement as a profile transition', () => {
    const root = QualityProfile.rehydrate(profile());
    const proposal: ImprovementProposal = {
      id: 'proposal-rollback',
      signalIds: ['workflow.needs_review_ratio'],
      target: {
        kind: 'agent_instruction',
        agentId: 'agent-reviewer',
        appendix: 'Prefer compact evidence.',
        rationale: 'Repeated review.',
      },
      confidence: 90,
      status: 'accepted',
    };

    root.addProposal(proposal);
    root.markImprovementRolledBack('proposal-rollback');
    root.markImprovementRolledBack('missing-proposal');

    expect(root.snapshot().proposals.find(candidate => candidate.id === 'proposal-rollback')?.status)
      .toBe('rejected');
  });
});

type QualityProfileObservationHistoryMutableSnapshot = ReturnType<ReturnType<QualityProfile['observationHistory']>['snapshot']> & {
  observations: Array<Omit<WorkflowObservation, 'context' | 'policy'> & {
    context?: WorkflowObservation['context'] extends infer T
      ? T extends undefined
        ? undefined
        : Omit<NonNullable<WorkflowObservation['context']>, 'handoffContextKinds'> & {
          handoffContextKinds: string[];
        }
      : never;
    policy?: WorkflowObservation['policy'] extends infer T
      ? T extends undefined
        ? undefined
        : Omit<NonNullable<WorkflowObservation['policy']>, 'requiredApprovals' | 'blockedCapabilities' | 'selectedAgentIds'> & {
          requiredApprovals: string[];
          blockedCapabilities: string[];
          selectedAgentIds?: string[];
        }
      : never;
  }>;
  runIds: string[];
  latestCapturedAt?: Date;
};

type QualityProfileSignalReviewMutableSnapshot = ReturnType<ReturnType<QualityProfile['signalReview']>['snapshot']> & {
  signals: Array<Omit<QualitySignal, 'status'> & {
    status: QualitySignal['status'];
  }>;
  metricIds: HarnessMetricConfig['id'][];
  failingMetricIds: HarnessMetricConfig['id'][];
  warningMetricIds: HarnessMetricConfig['id'][];
  passingMetricIds: HarnessMetricConfig['id'][];
};

type QualityProfileAssessmentBasisMutableSnapshot = ReturnType<QualityProfileAssessmentBasis['snapshot']> & {
  signalReview: ReturnType<ReturnType<QualityProfile['signalReview']>['snapshot']> & {
    failingMetricIds: HarnessMetricConfig['id'][];
  };
  settleableProposals: ReturnType<ReturnType<QualityProfile['settleableProposals']>['snapshot']> & {
    proposals: ImprovementProposal[];
    proposalIds: string[];
  };
};

type QualityProfileGateReviewMutableSnapshot = ReturnType<ReturnType<QualityProfile['gateReview']>['snapshot']> & {
  gates: Array<Omit<QualityGate, 'config'> & {
    config: Record<string, unknown>;
  }>;
  gateIds: string[];
  gateKinds: QualityGate['kind'][];
  triggeredMetricIds: HarnessMetricConfig['id'][];
};

type QualityProfileProposalInventoryMutableSnapshot = ReturnType<ReturnType<QualityProfile['proposalInventory']>['snapshot']> & {
  proposals: ImprovementProposal[];
  proposalIds: string[];
  pendingProposalIds: string[];
  acceptedProposalIds: string[];
  rejectedProposalIds: string[];
};
