import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';

export interface WorkspaceEditAccessPolicy {
  readonly reasons: readonly string[];
}

export interface WorkspaceEditAccessOutput<TPolicy extends WorkspaceEditAccessPolicy> {
  readonly kind: 'text';
  readonly summary: string;
  readonly content: string;
  readonly data: {
    readonly routeExecutionAuthority: TPolicy;
  };
}

export interface WorkspaceEditAccessTrace<TPolicy extends WorkspaceEditAccessPolicy> {
  readonly type: 'guardrail';
  readonly status: 'success';
  readonly summary: string;
  readonly detail: TPolicy;
}

export interface WorkspaceEditAccessPatch<TPolicy extends WorkspaceEditAccessPolicy> {
  readonly status: 'completed';
  readonly completedAt: number;
  readonly output: WorkspaceEditAccessOutput<TPolicy>;
}

export interface WorkspaceEditAccessBoundaryRunDescription {
  readonly label: string;
  readonly purpose: string;
}

export class WorkspaceEditAccessBoundary<TPolicy extends WorkspaceEditAccessPolicy> {
  private constructor(private readonly routeExecutionAuthority: TPolicy) {}

  static blockedByExecutionAuthority<TPolicy extends WorkspaceEditAccessPolicy>(
    routeExecutionAuthority: TPolicy,
  ): WorkspaceEditAccessBoundary<TPolicy> {
    return new WorkspaceEditAccessBoundary(routeExecutionAuthority);
  }

  static blockedByRuntimePolicy<TPolicy extends WorkspaceEditAccessPolicy>(
    legacyRuntimePolicy: TPolicy,
  ): WorkspaceEditAccessBoundary<TPolicy> {
    return this.blockedByExecutionAuthority(legacyRuntimePolicy);
  }

  static runDescription(): WorkspaceEditAccessBoundaryRunDescription {
    return {
      label: '워크스페이스 파일 작성 권한 확인',
      purpose: '선택한 모델 권한에 따라 파일 수정 요청을 처리할 수 있는지 확인합니다.',
    };
  }

  reply(): string {
    return [
      '현재 선택한 AI 모델 권한에서 워크스페이스 수정이 비활성화되어 있어 파일을 작성하지 않았습니다.',
      'Preset의 개인 환경 설정에서 워크스페이스 수정을 `제안만` 또는 `허용`으로 바꾸면, 다음 요청부터 파일 작성 계획과 승인 절차를 진행할 수 있습니다.',
    ].join('\n');
  }

  subAgentOutput(): WorkspaceEditAccessOutput<TPolicy> {
    return {
      kind: 'text',
      summary: '워크스페이스 수정 권한이 비활성화되어 작업을 중단했습니다.',
      content: this.reply(),
      data: { routeExecutionAuthority: this.routeExecutionAuthority },
    };
  }

  subAgentPatch(input: { readonly completedAt: number }): WorkspaceEditAccessPatch<TPolicy> {
    return {
      status: 'completed',
      completedAt: input.completedAt,
      output: this.subAgentOutput(),
    };
  }

  trace(): WorkspaceEditAccessTrace<TPolicy> {
    return {
      type: 'guardrail',
      status: 'success',
      summary: this.routeExecutionAuthority.reasons.join(' · ')
        || '워크스페이스 파일 작성 route contract가 실행 정책으로 구체화되었습니다.',
      detail: this.routeExecutionAuthority,
    };
  }

  runTrace(input: { readonly runId: string }): PromptRunTraceIntent {
    return {
      runId: input.runId,
      runKind: 'sub_agent',
      ...this.trace(),
    };
  }
}
