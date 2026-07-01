import { describe, expect, it } from 'vitest';
import {
  RuntimeNegotiationEvidenceSet,
  RuntimeNegotiationConsensusRecommendationSummary,
  RuntimeNegotiationEvidencePresence,
  RuntimeNegotiationGuardrailEvidenceSummary,
  RuntimeNegotiationOpeningMetrics,
  RuntimeNegotiationProposalRisks,
  RuntimeNegotiationRequestedPermissions,
  RuntimeNegotiationRoundProposalSummary,
  RuntimeNegotiationResolutionPolicy,
  RuntimeNegotiationSessionOpening,
  type RuntimeNegotiationEvidence,
} from '../domain/runtime-session/index.js';
import {
  createRunNegotiationSessionUseCase,
  DefaultRuntimeNegotiationSessionMaterialAssembler,
  type RuntimeNegotiationSessionMaterialAssembly,
} from '../application/use-cases/run-negotiation-session-use-case.js';

describe('RuntimeNegotiation', () => {
  it('derives evidence, stance, owner, and action from negotiation domain policy', () => {
    const source = {
      trigger: {
        kind: 'context_request' as const,
        summary: 'Need latest workspace diff.',
      },
      consensus: {
        decision: 'request_context',
        recommendations: ['Load diff first.'],
        unresolvedRisks: ['Diff may be stale.'],
      },
      guardrails: [{
        hookName: 'validateOutputContract',
        decision: 'warn',
        reason: 'Output is not verifiable yet.',
      }],
    };

    const evidence = RuntimeNegotiationEvidenceSet.collect(source);
    const policy = new RuntimeNegotiationResolutionPolicy();

    expect(evidence.toArray()).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'missing_context', source: 'trigger' }),
      expect.objectContaining({ kind: 'missing_context', source: 'consensus' }),
      expect.objectContaining({ kind: 'risk_unresolved', source: 'guardrail' }),
    ]));
    const stance = evidence.stanceDecision({ consensusDecision: source.consensus.decision });
    expect(stance.stance()).toBe('request_context');
    expect(stance.reason()).toBe('consensus_requests_context');
    expect(stance.snapshot()).toEqual({
      stance: 'request_context',
      reason: 'consensus_requests_context',
    });
    expect(evidence.stance({ consensusDecision: source.consensus.decision })).toBe(stance.stance());
    expect(policy.ownerFor(source)).toBe('orchestrator');
    expect(policy.actionFor(source)).toBe('request_context');
  });

  it('keeps negotiation stance reasons with evidence-derived proposal decisions', () => {
    const evidence = RuntimeNegotiationEvidenceSet.collect({
      trigger: {
        kind: 'scope_adjustment',
        summary: 'Scope needs narrowing.',
      },
      guardrails: [{
        hookName: 'scopeGuard',
        decision: 'allow',
      }],
    }).withEvidence([{
      kind: 'scope_mismatch',
      source: 'runtime_trace',
      severity: 'warning',
      summary: 'Requested scope includes unrelated module.',
    }]);

    const stance = evidence.stanceDecision({});

    expect(stance.stance()).toBe('modify_scope');
    expect(stance.reason()).toBe('scope_mismatch_evidence');
    expect(evidence.stance({})).toBe(stance.stance());
  });

  it('derives guardrail evidence from gate decision posture', () => {
    const evidence = RuntimeNegotiationEvidenceSet.collect({
      trigger: {
        kind: 'tool_policy_adjustment',
        summary: 'Tool policy needs review.',
      },
      guardrails: [
        {
          hookName: 'privateNetworkGuard',
          decision: 'block',
          reason: 'Private network access is blocked.',
        },
        {
          hookName: 'largePatchGuard',
          decision: 'warn',
          reason: 'Patch size requires review.',
        },
        {
          hookName: 'readOnlyGuard',
          decision: 'allow',
        },
      ],
    });

    expect(evidence.toArray()).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: 'policy_blocked',
        source: 'guardrail',
        severity: 'blocking',
        summary: 'Private network access is blocked.',
      }),
      expect.objectContaining({
        kind: 'risk_unresolved',
        source: 'guardrail',
        severity: 'warning',
        summary: 'Patch size requires review.',
      }),
    ]));
    expect(evidence.toArray()).not.toEqual(expect.arrayContaining([
      expect.objectContaining({
        source: 'guardrail',
        summary: 'readOnlyGuard',
      }),
    ]));
  });

  it('owns collected evidence and returned evidence arrays', () => {
    const sourceEvidence: RuntimeNegotiationEvidence = {
      kind: 'scope_mismatch',
      source: 'runtime_trace',
      severity: 'warning',
      summary: 'Initial scope mismatch.',
    };
    const extensionEvidence: RuntimeNegotiationEvidence = {
      kind: 'risk_unresolved',
      source: 'guardrail',
      severity: 'warning',
      summary: 'Initial risk.',
    };
    const evidence = RuntimeNegotiationEvidenceSet.collect({
      trigger: {
        kind: 'agent_disagreement',
        summary: 'Agents disagree.',
        evidence: [sourceEvidence],
      },
    }).withEvidence([extensionEvidence]);

    (sourceEvidence as { summary: string }).summary = 'mutated source';
    (extensionEvidence as { summary: string }).summary = 'mutated extension';
    const returned = evidence.toArray() as RuntimeNegotiationEvidence[];
    returned[0] = {
      ...returned[0],
      summary: 'mutated returned',
    };

    expect(evidence.toArray()).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'scope_mismatch', summary: 'Initial scope mismatch.' }),
      expect.objectContaining({ kind: 'risk_unresolved', summary: 'Initial risk.' }),
    ]));
  });

  it('expresses negotiation evidence presence as reusable read material', () => {
    const sourceEvidence: RuntimeNegotiationEvidence[] = [
      {
        kind: 'policy_blocked',
        source: 'guardrail',
        severity: 'blocking',
        summary: 'Blocked.',
      },
      {
        kind: 'risk_unresolved',
        source: 'guardrail',
        severity: 'warning',
        summary: 'Risk remains.',
      },
    ];
    const presence = RuntimeNegotiationEvidencePresence.from(sourceEvidence);

    sourceEvidence[0] = {
      kind: 'output_ready',
      source: 'sub_agent_output',
      summary: 'mutated',
    };

    expect(presence.hasKind('policy_blocked')).toBe(true);
    expect(presence.hasKind('output_ready')).toBe(false);
    expect(presence.hasBlockingPolicyEvidence()).toBe(true);
    expect(presence.riskSummaries()).toEqual(['Risk remains.']);
  });

  it('expresses proposal risks directly from collected negotiation evidence', () => {
    const evidence = RuntimeNegotiationEvidenceSet.collect({
      trigger: {
        kind: 'permission_gate',
        summary: 'Approval required.',
        risks: ['Approval missing.'],
      },
      consensus: {
        decision: 'proceed_with_approval',
        recommendations: ['Ask for approval.'],
        unresolvedRisks: ['Approval missing.', 'Patch may be broad.'],
      },
      evidence: [{
        kind: 'risk_unresolved',
        source: 'runtime_trace',
        severity: 'warning',
        summary: 'Patch may be broad.',
      }],
    });

    const proposalRisks = evidence.proposalRisks({
      triggerRisks: ['Approval missing.'],
      consensusRisks: ['Patch may be broad.'],
    });
    const firstRead = proposalRisks.riskItems();
    (firstRead as string[]).push('mutated');

    expect(proposalRisks.hasRisks()).toBe(true);
    expect(proposalRisks.riskItems()).toEqual([
      'Approval missing.',
      'Patch may be broad.',
    ]);
    expect(evidence.risks({
      triggerRisks: ['Approval missing.'],
      consensusRisks: ['Patch may be broad.'],
    })).toEqual([
      'Approval missing.',
      'Patch may be broad.',
    ]);
  });

  it('allows the negotiation use-case to depend on a policy role', () => {
    const session = createRunNegotiationSessionUseCase({
      policy: {
        actionFor: () => 'resume_without_approval',
        ownerFor: () => 'quorum',
        confidenceFor: () => 0.91,
      },
    }).conduct({
      id: 'negotiation-di',
      requestRefId: 'req-1',
      orchestratorRunId: 'run-orchestrator',
      trigger: {
        kind: 'agent_disagreement',
        title: 'Agent disagreement',
        summary: 'Agents disagree about the output.',
      },
      subAgentRuns: [{
        id: 'run-agent',
        label: 'Review Agent',
        output: {
          kind: 'text',
          summary: 'Looks acceptable.',
        },
      }],
      createdAt: 1,
    });

    expect(session.decisionOwner).toBe('quorum');
    expect(session.recommendedAction).toBe('resume_without_approval');
    expect(session.rounds[0]?.proposals[0]).toMatchObject({
      confidence: 0.91,
      stance: 'approve',
    });
  });

  it('allows the negotiation use-case to depend on an injected opener role', () => {
    const opened: string[] = [];
    const session = createRunNegotiationSessionUseCase({
      opener: {
        open(input) {
          opened.push(input.id);
          return {
            id: input.id,
            requestRefId: input.requestRefId,
            orchestratorRunId: input.orchestratorRunId,
            subAgentRunIds: input.subAgentRuns.map(run => run.id),
            kind: input.trigger.kind,
            status: 'open',
            title: input.trigger.title,
            summary: input.trigger.summary,
            decisionOwner: 'policy',
            participants: [],
            rounds: [],
            responses: [],
            recommendedAction: 'request_context',
            consensus: input.consensus,
            createdAt: input.createdAt ?? 0,
            updatedAt: input.createdAt ?? 0,
          };
        },
      },
    }).conduct({
      id: 'negotiation-opener',
      requestRefId: 'req-1',
      orchestratorRunId: 'run-orchestrator',
      trigger: {
        kind: 'context_request',
        title: 'Context request',
        summary: 'More context is required.',
      },
      subAgentRuns: [{
        id: 'run-context',
        label: 'Context Agent',
      }],
      createdAt: 5,
    });

    expect(opened).toEqual(['negotiation-opener']);
    expect(session).toMatchObject({
      id: 'negotiation-opener',
      decisionOwner: 'policy',
      recommendedAction: 'request_context',
      subAgentRunIds: ['run-context'],
    });
  });

  it('assembles negotiation session material through an injected collaborator', () => {
    const received: unknown[] = [];
    const defaultAssembler = new DefaultRuntimeNegotiationSessionMaterialAssembler();
    const materialAssembler: RuntimeNegotiationSessionMaterialAssembly = {
      assemble(input) {
        received.push({
          id: input.request.id,
          triggerKind: input.request.trigger.kind,
        });
        return defaultAssembler.assemble(input);
      },
    };
    const session = createRunNegotiationSessionUseCase({
      policy: {
        actionFor: () => 'request_context',
        ownerFor: () => 'orchestrator',
        confidenceFor: () => 0.67,
      },
      materialAssembler,
    }).conduct({
      id: 'negotiation-material',
      requestRefId: 'req-1',
      orchestratorRunId: 'run-orchestrator',
      trigger: {
        kind: 'context_request',
        title: 'Context request',
        summary: 'More context is required.',
      },
      subAgentRuns: [{
        id: 'run-context',
        label: 'Context Agent',
      }],
      createdAt: 7,
    });

    expect(session.id).toBe('negotiation-material');
    expect(session.recommendedAction).toBe('request_context');
    expect(received).toEqual([{
      id: 'negotiation-material',
      triggerKind: 'context_request',
    }]);
  });

  it('uses an injected clock when opening a negotiation without createdAt', () => {
    const session = createRunNegotiationSessionUseCase({
      policy: {
        actionFor: () => 'request_context',
        ownerFor: () => 'orchestrator',
        confidenceFor: () => 0.67,
      },
      clock: {
        now: () => new Date('2026-06-29T00:00:00.000Z'),
        nowMs: () => 12345,
      },
    }).conduct({
      id: 'negotiation-clock',
      requestRefId: 'req-clock',
      orchestratorRunId: 'run-orchestrator',
      trigger: {
        kind: 'context_request',
        title: 'Context request',
        summary: 'More context is required.',
      },
      subAgentRuns: [{
        id: 'run-context',
        label: 'Context Agent',
      }],
    });

    expect(session.createdAt).toBe(12345);
    expect(session.updatedAt).toBe(12345);
  });

  it('opens a negotiation session from participant runs through the runtime-session domain', () => {
    const opening = RuntimeNegotiationSessionOpening.forRequest({
      source: {
        id: 'negotiation-domain',
        requestRefId: 'req-1',
        orchestratorRunId: 'run-orchestrator',
        trigger: {
          kind: 'permission_gate',
          title: 'Workspace edit approval',
          summary: 'Workspace write needs approval.',
          requestedPermissions: ['workspace.edit'],
          risks: ['파일 쓰기 권한 필요'],
        },
        consensus: {
          decision: 'proceed_with_approval',
          agreementScore: 0.8,
          recommendations: ['Ask the user.'],
          unresolvedRisks: ['Approval not granted.'],
        },
        subAgentRuns: [{
          id: 'run-agent',
          label: 'Edit Agent',
          output: {
            kind: 'workspace_edit',
            summary: 'Prepared workspace edit.',
            data: { files: ['README.md'] },
          },
        }],
        traceEventIds: ['trace-1'],
      },
      policy: new RuntimeNegotiationResolutionPolicy(),
      createdAt: 10,
    });
    const plan = opening.openingPlan();
    const session = plan.snapshot();
    const summary = plan.openingSummary();
    const metrics = RuntimeNegotiationOpeningMetrics.from(session);

    expect(plan.decisionOwner()).toBe('user');
    expect(plan.recommendedAction()).toBe('promote_to_approval');
    expect(plan.participantCount()).toBe(2);
    expect(plan.proposalCount()).toBe(1);
    expect(metrics.snapshot()).toEqual({
      participantCount: 2,
      proposalCount: 1,
      requiresUserDecision: true,
    });
    expect(summary.snapshot()).toEqual({
      decisionOwner: 'user',
      recommendedAction: 'promote_to_approval',
      participantCount: 2,
      proposalCount: 1,
      requiresUserDecision: true,
    });
    expect(summary.requiresUserDecision()).toBe(true);
    expect(opening.snapshot()).toEqual(session);
    expect(session).toMatchObject({
      id: 'negotiation-domain',
      status: 'open',
      decisionOwner: 'user',
      recommendedAction: 'promote_to_approval',
      participants: [
        { runId: 'run-orchestrator', role: 'orchestrator' },
        { runId: 'run-agent', role: 'sub_agent' },
      ],
      rounds: [{
        id: 'negotiation-domain-round-0',
        status: 'ready',
        summary: '1개 agent 의견을 수집했습니다.',
        proposals: [{
          id: 'negotiation-domain-proposal-0',
          participantRunId: 'run-agent',
          stance: 'approve',
          requestedPermissions: ['workspace.edit'],
          suggestedChanges: { files: ['README.md'] },
          traceEventIds: ['trace-1'],
        }],
      }],
    });
    expect(session.rounds[0]?.proposals[0]?.risks).toEqual([
      '파일 쓰기 권한 필요',
      'Approval not granted.',
    ]);
  });

  it('keeps negotiation opening plan snapshots isolated from internal arrays', () => {
    const source = {
      id: 'negotiation-isolated',
      requestRefId: 'req-1',
      orchestratorRunId: 'run-orchestrator',
      trigger: {
        kind: 'agent_disagreement' as const,
        title: 'Agent disagreement',
        summary: 'Agents disagree.',
        requestedPermissions: ['workspace.edit'],
      },
      consensus: {
        decision: 'proceed',
        recommendations: ['Proceed.'],
      },
      subAgentRuns: [{
        id: 'run-agent',
        label: 'Review Agent',
        output: {
          kind: 'text',
          summary: 'Looks acceptable.',
          data: {
            files: ['README.md'],
            reviewedAt: new Date('2026-06-29T00:00:00.000Z'),
          },
        },
      }],
      traceEventIds: ['trace-1'],
    };
    const opening = RuntimeNegotiationSessionOpening.forRequest({
      source,
      policy: new RuntimeNegotiationResolutionPolicy(),
      createdAt: 10,
    });

    source.trigger.requestedPermissions.push('mutated');
    source.consensus.recommendations.push('mutated');
    source.subAgentRuns[0]?.output?.data.files.push('mutated');
    source.subAgentRuns[0]?.output?.data.reviewedAt.setUTCFullYear(2030);
    source.traceEventIds.push('trace-mutated');

    const snapshot = opening.openingPlan().snapshot();
    (snapshot.rounds[0]?.proposals as unknown[]).push({
      id: 'mutated',
      participantRunId: 'mutated',
      participantLabel: 'Mutated',
      stance: 'reject',
      confidence: 0,
      rationale: 'mutated',
      requestedPermissions: [],
      risks: [],
      traceEventIds: [],
      createdAt: 10,
    });
    (snapshot.consensus?.recommendations as string[]).push('mutated');
    const suggestedChanges = snapshot.rounds[0]?.proposals[0]?.suggestedChanges as {
      files: string[];
      reviewedAt: Date;
    };
    suggestedChanges.files.push('snapshot-mutated');
    suggestedChanges.reviewedAt.setUTCFullYear(2031);
    (snapshot.rounds[0]?.proposals[0]?.traceEventIds as string[]).push('snapshot-mutated');

    const nextSnapshot = opening.openingPlan().snapshot();
    const nextSuggestedChanges = nextSnapshot.rounds[0]?.proposals[0]?.suggestedChanges as {
      files: string[];
      reviewedAt: Date;
    };

    expect(nextSnapshot.rounds[0]?.proposals).toHaveLength(1);
    expect(nextSnapshot.consensus?.recommendations).toEqual(['Proceed.']);
    expect(nextSnapshot.rounds[0]?.proposals[0]?.requestedPermissions).toEqual(['workspace.edit']);
    expect(nextSnapshot.rounds[0]?.proposals[0]?.traceEventIds).toEqual(['trace-1']);
    expect(nextSuggestedChanges.files).toEqual(['README.md']);
    expect(nextSuggestedChanges.reviewedAt.toISOString()).toBe('2026-06-29T00:00:00.000Z');
  });

  it('expresses negotiation round proposal summary as reusable read material', () => {
    const emptySummary = RuntimeNegotiationRoundProposalSummary.from([]);
    const proposalSummary = RuntimeNegotiationRoundProposalSummary.from([
      {
        id: 'proposal-1',
        participantRunId: 'run-agent',
        participantLabel: 'Review Agent',
        stance: 'approve',
        confidence: 0.8,
        rationale: 'Looks good.',
        requestedPermissions: [],
        risks: [],
        traceEventIds: [],
        createdAt: 10,
      },
    ]);

    expect(emptySummary.proposalCount()).toBe(0);
    expect(emptySummary.text()).toBe('조정에 필요한 agent 의견이 아직 없습니다.');
    expect(proposalSummary.proposalCount()).toBe(1);
    expect(proposalSummary.text()).toBe('1개 agent 의견을 수집했습니다.');
  });

  it('expresses negotiation proposal risks as reusable read material', () => {
    const risks = RuntimeNegotiationProposalRisks.from([
      'Approval not granted.',
      'Approval not granted.',
      'Patch may be stale.',
    ]);
    const emptyRisks = RuntimeNegotiationProposalRisks.from([]);
    const firstRead = risks.riskItems() as string[];
    firstRead.push('mutated');

    expect(risks.hasRisks()).toBe(true);
    expect(risks.riskItems()).toEqual(['Approval not granted.', 'Patch may be stale.']);
    expect(emptyRisks.hasRisks()).toBe(false);
    expect(emptyRisks.riskItems()).toEqual([]);
  });

  it('expresses negotiation requested permissions as reusable read material', () => {
    const permissions = RuntimeNegotiationRequestedPermissions.from([
      'workspace.edit',
      'mcp:filesystem',
    ]);
    const emptyPermissions = RuntimeNegotiationRequestedPermissions.from();
    const firstRead = permissions.permissionIds() as string[];
    firstRead.push('mutated');

    expect(permissions.hasPermissions()).toBe(true);
    expect(permissions.permissionIds()).toEqual(['workspace.edit', 'mcp:filesystem']);
    expect(permissions.approvalSummary()).toBe('권한 승인 필요: workspace.edit, mcp:filesystem');
    expect(emptyPermissions.hasPermissions()).toBe(false);
    expect(emptyPermissions.permissionIds()).toEqual([]);
  });

  it('expresses consensus recommendation summary as reusable read material', () => {
    const summary = RuntimeNegotiationConsensusRecommendationSummary.from({
      decision: 'request_context',
      recommendations: ['Load diff first.', 'Then retry.'],
    });
    const fallback = RuntimeNegotiationConsensusRecommendationSummary.from({
      decision: 'request_context',
      recommendations: [],
    });

    expect(summary.text()).toBe('Load diff first. Then retry.');
    expect(fallback.text()).toBe('Consensus requested additional context.');
  });

  it('expresses guardrail evidence summary as reusable read material', () => {
    expect(RuntimeNegotiationGuardrailEvidenceSummary.from({
      hookName: 'privateNetworkGuard',
      decision: 'block',
      reason: 'Private network access is blocked.',
    }).text()).toBe('Private network access is blocked.');

    expect(RuntimeNegotiationGuardrailEvidenceSummary.from({
      hookName: 'largePatchGuard',
      decision: 'warn',
    }).text()).toBe('largePatchGuard');
  });
});
