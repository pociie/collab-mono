import type {
  WorkspaceEditApprovalResolution,
} from '../../../../domain/prompt-run/index.js';
import type {
  ApprovalWorkflowClientPort,
  ApprovalWorkflowRunPort,
} from '../conclusion/workspace-approval-conclusion-application.js';

export interface WorkspaceApprovalConclusionApplier {
  reject<Client extends ApprovalWorkflowClientPort>(
    client: Client,
    approval: Extract<WorkspaceEditApprovalResolution, { outcome: 'rejected' }>['approval'],
    pending: Extract<WorkspaceEditApprovalResolution, { outcome: 'rejected' }>['pending'],
    runs: ApprovalWorkflowRunPort<Client>,
  ): void;
  accept<Client extends ApprovalWorkflowClientPort>(
    client: Client,
    pending: Extract<WorkspaceEditApprovalResolution, { outcome: 'accepted' }>['pending'],
    runs: ApprovalWorkflowRunPort<Client>,
  ): Promise<void>;
}

export interface WorkspaceApprovalResolutionApplier {
  apply<Client extends ApprovalWorkflowClientPort>(
    client: Client,
    resolution: WorkspaceEditApprovalResolution,
    runs: ApprovalWorkflowRunPort<Client>,
  ): Promise<void>;
}

export class WorkspaceApprovalResolutionWorkflowService {
  constructor(
    private readonly workspaceApprovals: WorkspaceApprovalConclusionApplier,
  ) {}

  async apply<Client extends ApprovalWorkflowClientPort>(
    client: Client,
    resolution: WorkspaceEditApprovalResolution,
    runs: ApprovalWorkflowRunPort<Client>,
  ): Promise<void> {
    if (resolution.outcome === 'missing') return;

    if (resolution.outcome === 'rejected') {
      this.workspaceApprovals.reject(client, resolution.approval, resolution.pending, runs);
      return;
    }

    await this.workspaceApprovals.accept(client, resolution.pending, runs);
  }
}
