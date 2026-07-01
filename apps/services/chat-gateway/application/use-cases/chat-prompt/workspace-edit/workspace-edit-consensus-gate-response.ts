import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  RunTraceEvent,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  WorkspaceEditPlan,
} from '../../../../domain/prompt-run/index.js';
import type {
  ConsensusReport,
} from '../../../../domain/prompt-run/index.js';
import {
  consensusReportFromTrace,
  PromptRunRouteExecutionProjection,
  WorkspaceEditApprovalGateSettlement,
} from '../../../../domain/prompt-run/index.js';
import type {
  DynamicWorkflowConsensusMergeDecision,
  MergeDynamicWorkflowConsensus,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  OrchestratorRun,
} from '../../../../domain/prompt-run/index.js';

import type {
  ConsensusGateTraceCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';

export interface WorkspaceEditConsensusGateResponseResult {
  readonly consensusTrace?: RunTraceEvent;
  readonly consensusReport?: ConsensusReport;
  readonly workspaceEditGate: DynamicWorkflowConsensusMergeDecision;
}

export class WorkspaceEditConsensusGateResponse {
  private constructor(private readonly context: {
    readonly client: ChatPromptClientPort;
    readonly runs: ConsensusGateTraceCollaboration;
    readonly mergeDynamicWorkflowConsensus: MergeDynamicWorkflowConsensus;
  }) {}

  static from(input: {
    readonly client: ChatPromptClientPort;
    readonly runs: ConsensusGateTraceCollaboration;
    readonly mergeDynamicWorkflowConsensus: MergeDynamicWorkflowConsensus;
  }): WorkspaceEditConsensusGateResponse {
    return new WorkspaceEditConsensusGateResponse({
      client: input.client,
      runs: input.runs,
      mergeDynamicWorkflowConsensus: input.mergeDynamicWorkflowConsensus,
    });
  }

  publish(input: {
    readonly orchestratorRun: OrchestratorRun;
    readonly subAgentRun: SubAgentRun;
    readonly plan: WorkspaceEditPlan;
  }): WorkspaceEditConsensusGateResponseResult {
    const consensusTraceEmission = this.context.runs.emitConsensusTrace(
      this.context.client,
      input.orchestratorRun,
    );
    const consensusTrace = consensusTraceEmission.trace();
    const consensusReport = consensusReportFromTrace(consensusTrace);
    const workspaceEditGate = this.context.mergeDynamicWorkflowConsensus.conduct({
      route: 'workspace_edit_plan',
      baseAnswer: input.plan.summary,
      consensus: consensusReport,
    });
    this.context.runs.emitRunTrace(this.context.client, PromptRunRouteExecutionProjection.consensusGateTrace({
      runId: input.subAgentRun.id,
      decision: workspaceEditGate,
      summaryPrefix: WorkspaceEditApprovalGateSettlement.consensusTracePrefix(),
      detail: { consensus: consensusReport, decision: workspaceEditGate },
    }));
    return {
      consensusTrace,
      consensusReport,
      workspaceEditGate,
    };
  }
}
