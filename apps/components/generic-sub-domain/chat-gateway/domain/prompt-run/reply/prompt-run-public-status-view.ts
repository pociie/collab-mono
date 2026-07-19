import {
  PromptRunContextEvidenceInspectionProjection,
} from '../context/prompt-run-context-evidence-inspection-projection.js';
import type {
  PromptRunLifecycleStatus,
} from '../lifecycle/prompt-run-lifecycle.js';
import type {
  WorkspaceEditApprovalRequest,
  WorkspaceEditApprovalStatus,
} from '../workspace-edit/workspace-edit-approval-request-types.js';
import type {
  CoordinationDecisionAction,
  NegotiationSessionKind,
  NegotiationSessionStatus,
} from '../../coordination/index.js';
import type {
  PromptRunContextEvidenceInspectionInput,
  PromptRunContextEvidenceInspectionProjectionSnapshot,
} from '../context/prompt-run-context-evidence-inspection-types.js';

export interface PromptRunPublicTrace {
  readonly id: string;
  readonly runId: string;
  readonly runKind?: 'orchestrator' | 'sub_agent';
  readonly ts: number;
  readonly type: string;
  readonly status?: 'running' | 'success' | 'failed';
  readonly summary: string;
  readonly detail?: unknown;
}

export interface PromptRunPublicOrchestratorRun {
  readonly id: string;
  readonly userInstruction: string;
  readonly status: PromptRunLifecycleStatus;
  readonly subAgentRunIds: readonly string[];
  readonly finalAnswer?: string;
}

export interface PromptRunPublicSubAgentRun {
  readonly id: string;
  readonly orchestratorRunId: string;
  readonly label: string;
  readonly purpose: string;
  readonly instruction: string;
  readonly status: PromptRunLifecycleStatus;
  readonly providerId?: string;
  readonly model?: string;
  readonly output?: {
    readonly summary: string;
    readonly content?: string;
  };
}

export interface PromptRunPublicApproval {
  readonly status: WorkspaceEditApprovalStatus;
  readonly title: string;
  readonly summary: string;
  readonly reason: string;
  readonly action: WorkspaceEditApprovalRequest['action'];
  readonly files?: readonly unknown[];
}

export interface PromptRunPublicCoordination {
  readonly id: string;
  readonly orchestratorRunId: string;
  readonly title: string;
  readonly summary: string;
  readonly kind?: NegotiationSessionKind;
  readonly status?: NegotiationSessionStatus;
  readonly recommendedAction?: CoordinationDecisionAction;
  readonly proposals: readonly unknown[];
  readonly responses: readonly {
    readonly response: unknown;
  }[];
  readonly updatedAt: number;
}

export interface PromptRunPublicNegotiationSession {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly kind?: NegotiationSessionKind;
  readonly recommendedAction?: CoordinationDecisionAction;
  readonly rounds: readonly {
    readonly proposals: readonly unknown[];
  }[];
}

export interface PromptRunPublicQualitySnapshot {
  readonly profileCount: number;
  readonly pendingProposalCount: number;
  readonly pendingHandoffReloadRequestCount: number;
  readonly blockingHandoffReloadRequestCount: number;
  readonly handoffReloadRequests: readonly {
    readonly severity: string;
    readonly reason: string;
    readonly summary: string;
    readonly missingEvidence: readonly unknown[];
    readonly reloadPlan: {
      readonly requiredContextKinds: readonly string[];
      readonly requireOperatorReview: boolean;
    };
  }[];
  readonly profiles: readonly {
    readonly declarationId: string;
    readonly observationCount: number;
    readonly urgentSignals: readonly unknown[];
    readonly pendingProposals: readonly unknown[];
  }[];
}

export interface PromptRunPublicStatusSnapshot extends PromptRunContextEvidenceInspectionInput {
  readonly activeOrchestratorRuns: readonly PromptRunPublicOrchestratorRun[];
  readonly activeSubAgentRuns: readonly PromptRunPublicSubAgentRun[];
  readonly recentCompletedSubAgentRuns: readonly PromptRunPublicSubAgentRun[];
  readonly recentFailedRuns: ReadonlyArray<PromptRunPublicOrchestratorRun | PromptRunPublicSubAgentRun>;
  readonly tracesByRunId: Record<string, readonly PromptRunPublicTrace[]>;
  readonly pendingApprovals: readonly PromptRunPublicApproval[];
  readonly activeCoordinations: readonly PromptRunPublicCoordination[];
  readonly activeNegotiationSessions: readonly PromptRunPublicNegotiationSession[];
  readonly quality?: PromptRunPublicQualitySnapshot;
}

export interface PromptRunPublicStatusViewInput {
  readonly snapshot: PromptRunPublicStatusSnapshot;
  readonly subAgentRunById: (runId: string) => PromptRunPublicSubAgentRun | undefined;
}

export interface PromptRunPublicTraceView {
  readonly phase: string;
  readonly status?: PromptRunPublicTrace['status'];
  readonly summary: string;
}

export interface PromptRunPublicSubAgentView {
  readonly label: string;
  readonly purpose: string;
  readonly status: PromptRunLifecycleStatus;
  readonly instruction: string;
  readonly provider?: string;
  readonly model?: string;
  readonly phase: readonly PromptRunPublicTraceView[];
  readonly outputSummary?: string;
  readonly output?: string;
}

export interface PromptRunPublicTaskView {
  readonly request: string;
  readonly status: PromptRunLifecycleStatus;
  readonly phase: readonly PromptRunPublicTraceView[];
  readonly subAgents: readonly PromptRunPublicSubAgentView[];
}

export interface PromptRunPublicApprovalView {
  readonly title: string;
  readonly summary: string;
  readonly reason: string;
  readonly action: PromptRunPublicApproval['action'];
  readonly fileCount: number;
}

export interface PromptRunPublicNegotiationView {
  readonly title: string;
  readonly summary: string;
  readonly kind?: NegotiationSessionKind;
  readonly recommendedAction?: CoordinationDecisionAction;
  readonly proposalCount: number;
}

export interface PromptRunPublicQualityView {
  readonly profileCount: number;
  readonly pendingProposalCount: number;
  readonly pendingHandoffReloadRequestCount: number;
  readonly blockingHandoffReloadRequestCount: number;
  readonly handoffReloadRequests: readonly {
    readonly severity: string;
    readonly reason: string;
    readonly summary: string;
    readonly missingEvidence: readonly unknown[];
    readonly requiredContextKinds: readonly string[];
    readonly requireOperatorReview: boolean;
  }[];
  readonly profiles: readonly {
    readonly declarationId: string;
    readonly observationCount: number;
    readonly urgentSignals: readonly unknown[];
    readonly pendingProposals: readonly unknown[];
  }[];
}

export interface PromptRunPublicRecentFailedRunView {
  readonly kind: 'orchestrator' | 'sub_agent';
  readonly label: string;
  readonly status: PromptRunLifecycleStatus;
  readonly summary?: string;
}

export interface PromptRunPublicStatusViewSnapshot {
  readonly now: string;
  readonly counts: {
    readonly activeOrchestratorRuns: number;
    readonly activeSubAgentRuns: number;
    readonly pendingApprovals: number;
    readonly activeNegotiations: number;
    readonly recentCompleted: number;
    readonly recentFailed: number;
  };
  readonly activeTasks: readonly PromptRunPublicTaskView[];
  readonly pendingApprovals: readonly PromptRunPublicApprovalView[];
  readonly activeNegotiations: readonly PromptRunPublicNegotiationView[];
  readonly contextEvidence: PromptRunContextEvidenceInspectionProjectionSnapshot;
  readonly quality?: PromptRunPublicQualityView;
  readonly recentCompleted: readonly PromptRunPublicSubAgentView[];
  readonly recentFailed: readonly PromptRunPublicRecentFailedRunView[];
}

function compactText(value: string, maxLength: number): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

function isPromptRunPublicSubAgentRun(
  run: PromptRunPublicOrchestratorRun | PromptRunPublicSubAgentRun | undefined,
): run is PromptRunPublicSubAgentRun {
  return Boolean(run && 'orchestratorRunId' in run);
}

export class PromptRunPublicStatusView {
  static from(input: PromptRunPublicStatusViewInput): PromptRunPublicStatusViewSnapshot {
    const snapshot = input.snapshot;
    const visibleSubAgents = new Set([
      ...snapshot.activeSubAgentRuns.map(run => run.id),
      ...snapshot.recentCompletedSubAgentRuns.map(run => run.id),
      ...snapshot.recentFailedRuns
        .filter(isPromptRunPublicSubAgentRun)
        .map(run => run.id),
    ]);
    const compactTrace = (runId: string) => (snapshot.tracesByRunId[runId] ?? [])
      .slice(-4)
      .map(trace => ({
        phase: trace.type,
        status: trace.status,
        summary: trace.summary.length > 160 ? `${trace.summary.slice(0, 160)}…` : trace.summary,
      }));
    const compactSubAgent = (run: PromptRunPublicSubAgentRun) => ({
      label: run.label,
      purpose: run.purpose,
      status: run.status,
      instruction: compactText(run.instruction, 220),
      provider: run.providerId,
      model: run.model,
      phase: compactTrace(run.id),
      outputSummary: run.output?.summary,
      output: run.output?.content ? compactText(run.output.content, 280) : undefined,
    });
    const pendingApprovals = snapshot.pendingApprovals
      .filter(approval => approval.status === 'pending')
      .map(approval => ({
        title: approval.title,
        summary: approval.summary,
        reason: approval.reason,
        action: approval.action,
        fileCount: approval.files?.length ?? 0,
      }));
    const activeNegotiations = snapshot.activeCoordinations.length
      ? snapshot.activeCoordinations.map(coordination => ({
        title: coordination.title,
        summary: coordination.summary,
        kind: coordination.kind,
        recommendedAction: coordination.recommendedAction,
        proposalCount: coordination.proposals.length,
      }))
      : snapshot.activeNegotiationSessions.map(session => ({
        title: session.title,
        summary: session.summary,
        kind: session.kind,
        recommendedAction: session.recommendedAction,
        proposalCount: session.rounds.reduce((sum: number, round) => sum + round.proposals.length, 0),
      }));

    return {
      now: snapshot.now,
      counts: {
        activeOrchestratorRuns: snapshot.activeOrchestratorRuns.length,
        activeSubAgentRuns: snapshot.activeSubAgentRuns.length,
        pendingApprovals: pendingApprovals.length,
        activeNegotiations: activeNegotiations.length,
        recentCompleted: snapshot.recentCompletedSubAgentRuns.length,
        recentFailed: snapshot.recentFailedRuns.length,
      },
      activeTasks: snapshot.activeOrchestratorRuns.map(run => ({
        request: compactText(run.userInstruction, 180),
        status: run.status,
        phase: compactTrace(run.id),
        subAgents: run.subAgentRunIds
          .map(id => snapshot.activeSubAgentRuns.find(sub => sub.id === id) ?? input.subAgentRunById(id))
          .filter(isPromptRunPublicSubAgentRun)
          .filter(sub => visibleSubAgents.has(sub.id))
          .map(compactSubAgent),
      })),
      pendingApprovals,
      activeNegotiations,
      contextEvidence: PromptRunContextEvidenceInspectionProjection.project(snapshot),
      quality: snapshot.quality ? {
        profileCount: snapshot.quality.profileCount,
        pendingProposalCount: snapshot.quality.pendingProposalCount,
        pendingHandoffReloadRequestCount: snapshot.quality.pendingHandoffReloadRequestCount,
        blockingHandoffReloadRequestCount: snapshot.quality.blockingHandoffReloadRequestCount,
        handoffReloadRequests: snapshot.quality.handoffReloadRequests.slice(0, 5).map(request => ({
          severity: request.severity,
          reason: request.reason,
          summary: request.summary,
          missingEvidence: request.missingEvidence,
          requiredContextKinds: request.reloadPlan.requiredContextKinds,
          requireOperatorReview: request.reloadPlan.requireOperatorReview,
        })),
        profiles: snapshot.quality.profiles.slice(0, 5).map(profile => ({
          declarationId: profile.declarationId,
          observationCount: profile.observationCount,
          urgentSignals: profile.urgentSignals.slice(0, 6),
          pendingProposals: profile.pendingProposals.slice(0, 6),
        })),
      } : undefined,
      recentCompleted: snapshot.recentCompletedSubAgentRuns.slice(0, 5).map(compactSubAgent),
      recentFailed: snapshot.recentFailedRuns.slice(0, 5).map(run => ({
        kind: isPromptRunPublicSubAgentRun(run) ? 'sub_agent' : 'orchestrator',
        label: 'label' in run ? run.label : 'Orchestrator',
        status: run.status,
        summary: isPromptRunPublicSubAgentRun(run) ? run.output?.summary : run.finalAnswer,
      })),
    };
  }
}
