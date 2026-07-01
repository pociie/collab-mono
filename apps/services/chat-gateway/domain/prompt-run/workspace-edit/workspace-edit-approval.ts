import type {
  WorkspaceEditApprovalConclusion,
  WorkspaceEditApprovalPlan,
  WorkspaceEditApprovalRef,
  WorkspaceEditDiffSummary,
} from './workspace-edit-approval-conclusion.js';

export class WorkspaceEditApprovalDecision {
  private constructor(private readonly ref: WorkspaceEditApprovalRef) {}

  static forRequest(ref: WorkspaceEditApprovalRef): WorkspaceEditApprovalDecision {
    return new WorkspaceEditApprovalDecision(ref);
  }

  denyExecution(): WorkspaceEditApprovalConclusion {
    const message = '사용자가 권한 확인을 거부해 작업을 중단했습니다.';
    return {
      kind: 'workspace_edit_denied',
      runTransitions: [
        {
          target: 'sub_agent',
          status: 'cancelled',
          output: { kind: 'error', summary: '사용자가 권한 확인을 거부했습니다.' },
        },
        {
          target: 'orchestrator',
          status: 'cancelled',
          finalAnswer: message,
        },
      ],
      runTraces: [],
      clientTraces: [],
      reply: {
        kind: 'error',
        message,
      },
    };
  }

  cannotResumeApprovedEdit(): WorkspaceEditApprovalConclusion {
    return {
      kind: 'approved_edit_cannot_resume',
      runTransitions: [],
      runTraces: [],
      clientTraces: [],
      reply: {
        kind: 'error',
        message: '승인된 작업을 찾을 수 없습니다.',
      },
    };
  }

  resumeApprovedEdit(plan: unknown): WorkspaceEditApprovalConclusion {
    return {
      kind: 'approved_edit_resumed',
      runTransitions: [{
        target: 'sub_agent',
        status: 'running',
        output: {
          kind: 'structured',
          summary: '사용자 승인을 받아 보존된 작업 컨텍스트로 재개합니다.',
          data: plan,
        },
      }],
      runTraces: [{
        runKind: 'sub_agent',
        type: 'file_edit',
        status: 'running',
        summary: '사용자 승인을 받아 워크스페이스 파일 작성을 시작합니다.',
      }],
      clientTraces: [],
    };
  }

  completeAppliedEdit(input: {
    readonly plan: WorkspaceEditApprovalPlan;
    readonly relativePaths: readonly string[];
    readonly diff: WorkspaceEditDiffSummary;
  }): WorkspaceEditApprovalConclusion {
    const reply = this.completedReply(input.plan, input.relativePaths);
    return {
      kind: 'workspace_edit_completed',
      runTransitions: [
        {
          target: 'sub_agent',
          status: 'completed',
          output: {
            kind: 'workspace_edit',
            summary: input.plan.summary || '워크스페이스 파일 작성을 완료했습니다.',
            content: reply,
            data: {
              files: input.relativePaths,
              verification: input.plan.verification ?? [],
            },
          },
        },
        {
          target: 'orchestrator',
          status: 'completed',
          finalAnswer: reply,
        },
      ],
      runTraces: [
        ...input.relativePaths.map(path => ({
          runKind: 'sub_agent' as const,
          type: 'file_edit' as const,
          status: 'success' as const,
          summary: path,
        })),
        {
          runKind: 'sub_agent',
          type: 'verification',
          status: input.diff.files.length > 0 ? 'success' : 'failed',
          summary: `git diff: ${input.diff.summary}`,
          detail: input.diff.files,
        },
        {
          runKind: 'sub_agent',
          type: 'output_created',
          status: 'success',
          summary: '워크스페이스 파일 작성 작업을 완료했습니다.',
          detail: { files: input.relativePaths },
        },
      ],
      clientTraces: [
        ...input.relativePaths.map(path => ({
          event: {
            type: 'workspace_file_edit',
            action: 'create',
            path,
            status: 'success',
            summary: '파일을 워크스페이스에 기록했습니다.',
          },
        })),
        {
          event: {
            type: 'file',
            action: 'edited',
            count: input.relativePaths.length,
            paths: input.relativePaths,
          },
        },
        {
          event: {
            type: 'git_diff',
            status: input.diff.files.length > 0 ? 'success' : 'failed',
            summary: input.diff.summary,
            files: input.diff.files,
          },
        },
      ],
      reply: {
        kind: 'completed',
        content: reply,
      },
    };
  }

  failAppliedEdit(message: string): WorkspaceEditApprovalConclusion {
    return {
      kind: 'workspace_edit_failed',
      runTransitions: [
        {
          target: 'sub_agent',
          status: 'failed',
          output: { kind: 'error', summary: message },
        },
        {
          target: 'orchestrator',
          status: 'failed',
          finalAnswer: message,
        },
      ],
      runTraces: [{
        runKind: 'sub_agent',
        type: 'error',
        status: 'failed',
        summary: message,
      }],
      clientTraces: [],
      reply: {
        kind: 'error',
        message,
      },
    };
  }

  private completedReply(
    plan: WorkspaceEditApprovalPlan,
    relativePaths: readonly string[],
  ): string {
    return [
      plan.summary || '워크스페이스 파일 작성을 완료했습니다.',
      '',
      relativePaths.length > 0
        ? `작성/수정한 파일:\n${relativePaths.map(path => `- ${path}`).join('\n')}`
        : '작성된 파일이 없습니다.',
      plan.verification?.length
        ? `\n확인 방법:\n${plan.verification.map(step => `- ${step}`).join('\n')}`
        : '',
    ].filter(Boolean).join('\n');
  }
}
