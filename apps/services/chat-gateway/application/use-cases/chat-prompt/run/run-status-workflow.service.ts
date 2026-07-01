import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import {
  coordinationsFromNegotiations,
} from '../../../../domain/coordination/index.js';
import {
  PromptRunStatusNegotiationProjection,
  PromptRunStatusView,
} from '../../../../domain/prompt-run/index.js';
import type {
  CoordinationNegotiationSessionRecord,
} from '../../../../domain/coordination/index.js';
import type {
  PromptRunPublicStatusViewSnapshot,
  RunStatusSnapshot,
} from '../../../../domain/prompt-run/index.js';
import type {
  RunStatusProjectionPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  InspectRuntime,
} from '../../../ports/inbound/runtime-inspection-use-case-ports.js';
import type {
  PromptRunRuntimeInspectionResult,
  WorkspaceEditApprovalRequest,
} from '../../../../domain/prompt-run/index.js';

export interface RunStatusApprovals {
  pendingApprovals(): readonly WorkspaceEditApprovalRequest[];
}

export interface RunStatusNegotiations {
  activeSessions(): readonly CoordinationNegotiationSessionRecord[];
  recentResolvedSessions(): readonly CoordinationNegotiationSessionRecord[];
}

export interface RunStatusRuns {
  statusSnapshot(pendingApprovals: readonly WorkspaceEditApprovalRequest[]): RunStatusSnapshot;
  publicStatusView(snapshot: RunStatusSnapshot): PromptRunPublicStatusViewSnapshot;
}

export class RunStatusWorkflowService implements InspectRuntime {
  constructor(
    private readonly approvals: RunStatusApprovals,
    private readonly negotiations: RunStatusNegotiations,
    private readonly runs: RunStatusRuns,
    private readonly publisher: RunStatusProjectionPublisher,
  ) {}

  snapshot(): RunStatusSnapshot {
    const base = this.runs.statusSnapshot(this.approvals.pendingApprovals());
    const negotiationProjection = PromptRunStatusNegotiationProjection.from({
      activeSessions: this.negotiations.activeSessions(),
      recentResolvedSessions: this.negotiations.recentResolvedSessions(),
      coordinationsFromSessions: coordinationsFromNegotiations,
    });
    return PromptRunStatusView.from(base).withNegotiations(negotiationProjection);
  }

  inspection(): PromptRunRuntimeInspectionResult {
    const snapshot = this.snapshot();
    return {
      inspectedAt: snapshot.now,
      status: this.runs.publicStatusView(snapshot),
    };
  }

  publishStatus(client: ChatPromptClientPort): void {
    this.publisher.runStatusSnapshot(client, this.snapshot());
  }

  publishSnapshot(client: ChatPromptClientPort): void {
    this.publishStatus(client);
  }

  publishInspection(client: ChatPromptClientPort): void {
    this.publisher.runtimeInspection(client, this.inspection());
  }
}
