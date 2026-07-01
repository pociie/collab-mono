import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import type {
  CoordinationNegotiationSessionRecord,
} from '../../../../domain/coordination/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
  ConsensusReport,
} from '../../../../domain/prompt-run/index.js';
import type {
  DynamicWorkflowConsensusMergeDecision,
  RunNegotiationSession,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  WorkspaceEditApprovalNegotiation,
} from '../../../../domain/prompt-run/index.js';
import type {
  NegotiationCoordinationPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  NegotiationSessions,
} from '../prompt-run/collaboration/prompt-run-negotiation-collaborations.js';
import type {
  RunTraceCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';
import type {
  PromptRouteControl,
} from '../prompt-route/index.js';
import {
  openWorkspaceEditApprovalNegotiation,
  type WorkspaceEditApprovalNegotiationCommand,
} from './workspace-edit-approval-negotiation.js';

export interface WorkspaceEditApprovalNegotiationOpener {
  (command: WorkspaceEditApprovalNegotiationCommand): CoordinationNegotiationSessionRecord;
}

export class WorkspaceEditApprovalNegotiationOpening {
  private constructor(private readonly context: {
    readonly client: ChatPromptClientPort;
    readonly runNegotiationSession: RunNegotiationSession;
    readonly negotiations: NegotiationSessions;
    readonly runs: RunTraceCollaboration;
    readonly clientPublisher: NegotiationCoordinationPublisher;
    readonly openApprovalNegotiation: WorkspaceEditApprovalNegotiationOpener;
  }) {}

  static from(input: {
    readonly client: ChatPromptClientPort;
    readonly runNegotiationSession: RunNegotiationSession;
    readonly negotiations: NegotiationSessions;
    readonly runs: RunTraceCollaboration;
    readonly clientPublisher: NegotiationCoordinationPublisher;
    readonly openApprovalNegotiation?: WorkspaceEditApprovalNegotiationOpener;
  }): WorkspaceEditApprovalNegotiationOpening {
    return new WorkspaceEditApprovalNegotiationOpening({
      client: input.client,
      runNegotiationSession: input.runNegotiationSession,
      negotiations: input.negotiations,
      runs: input.runs,
      clientPublisher: input.clientPublisher,
      openApprovalNegotiation: input.openApprovalNegotiation ?? openWorkspaceEditApprovalNegotiation,
    });
  }

  open(input: {
    readonly requestRef: PromptRunRequestRef;
    readonly orchestratorRun: OrchestratorRun;
    readonly primaryRun: SubAgentRun;
    readonly companionRuns: readonly SubAgentRun[];
    readonly routeControl: PromptRouteControl;
    readonly gate: DynamicWorkflowConsensusMergeDecision;
    readonly consensus?: ConsensusReport;
    readonly consensusTraceId?: string;
    readonly negotiation?: WorkspaceEditApprovalNegotiation;
    readonly requiresWorkspaceApproval?: boolean;
    readonly requiredRuntimeApprovals?: readonly string[];
  }): CoordinationNegotiationSessionRecord {
    return this.context.openApprovalNegotiation({
      runNegotiationSession: this.context.runNegotiationSession,
      negotiations: this.context.negotiations,
      runs: this.context.runs,
      clientPublisher: this.context.clientPublisher,
      client: this.context.client,
      requestRef: input.requestRef,
      orchestratorRun: input.orchestratorRun,
      primaryRun: input.primaryRun,
      companionRuns: input.companionRuns,
      routeControl: input.routeControl,
      gate: input.gate,
      consensus: input.consensus,
      consensusTraceId: input.consensusTraceId,
      negotiation: input.negotiation,
      requiresWorkspaceApproval: input.requiresWorkspaceApproval,
      requiredRuntimeApprovals: input.requiredRuntimeApprovals,
    });
  }
}
