import type {
  PromptReplyDeliverySnapshot,
} from '../reply/prompt-reply.js';
import type {
  PromptRunGitDiffFileSummary,
} from '../context/prompt-run-context-ref.js';

export interface WorkspaceEditApprovalPlan {
  readonly summary?: string;
  readonly verification?: readonly string[];
}

export interface WorkspaceEditDiffSummary {
  readonly summary: string;
  readonly files: readonly PromptRunGitDiffFileSummary[];
}

export interface WorkspaceEditApplicationResult {
  readonly writtenPaths: readonly string[];
  readonly relativePaths: readonly string[];
}

export interface WorkspaceEditApprovalRef {
  readonly requestRef: {
    readonly id: string;
    readonly label: string;
    readonly excerpt?: string;
  };
}

export type WorkspaceEditRunOutput =
  | {
      readonly kind: 'structured';
      readonly summary: string;
      readonly data: unknown;
    }
  | {
      readonly kind: 'workspace_edit';
      readonly summary: string;
      readonly content: string;
      readonly data: {
        readonly files: readonly string[];
        readonly verification: readonly string[];
      };
    }
  | {
      readonly kind: 'error';
      readonly summary: string;
    };

export interface WorkspaceEditRunTransition {
  readonly target: 'sub_agent' | 'orchestrator';
  readonly status: 'running' | 'completed' | 'failed' | 'cancelled';
  readonly output?: WorkspaceEditRunOutput;
  readonly finalAnswer?: string;
}

export interface WorkspaceEditRunTrace {
  readonly runKind: 'sub_agent';
  readonly type: 'file_edit' | 'verification' | 'output_created' | 'error';
  readonly status: 'running' | 'success' | 'failed';
  readonly summary: string;
  readonly detail?: unknown;
}

export interface WorkspaceEditClientTrace {
  readonly event: Record<string, unknown>;
}

export type WorkspaceEditReplyProjection =
  | {
      readonly kind: 'error';
      readonly message: string;
    }
  | {
      readonly kind: 'completed';
      readonly content: string;
    };

export type WorkspaceEditApprovalConclusionKind =
  | 'workspace_edit_denied'
  | 'approved_edit_cannot_resume'
  | 'approved_edit_resumed'
  | 'workspace_edit_completed'
  | 'workspace_edit_failed';

export interface WorkspaceEditApprovalConclusion {
  readonly kind: WorkspaceEditApprovalConclusionKind;
  readonly runTransitions: readonly WorkspaceEditRunTransition[];
  readonly runTraces: readonly WorkspaceEditRunTrace[];
  readonly clientTraces: readonly WorkspaceEditClientTrace[];
  readonly reply?: WorkspaceEditReplyProjection;
}

export interface WorkspaceEditRunPatch {
  readonly status: WorkspaceEditRunTransition['status'];
  readonly completedAt?: number;
  readonly output?: WorkspaceEditRunOutput;
  readonly finalAnswer?: string;
}

export interface WorkspaceEditRunTransitionPatch {
  readonly target: WorkspaceEditRunTransition['target'];
  readonly patch: WorkspaceEditRunPatch;
}

export interface WorkspaceEditApprovalRunPatches {
  readonly subAgent?: WorkspaceEditRunPatch;
  readonly orchestrator?: WorkspaceEditRunPatch;
}

export interface WorkspaceEditApprovalClientDelivery {
  readonly traceEvents: readonly Record<string, unknown>[];
  readonly errorMessage?: string;
  readonly replyDeltas: readonly string[];
  readonly consensusTraceRequested: boolean;
  readonly completion?: PromptReplyDeliverySnapshot['completion'];
}
