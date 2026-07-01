import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';

export type WorkspaceEditPlanningFileAction = 'create' | 'update';

export interface WorkspaceEditPlanningPlan {
  readonly summary: string;
  readonly files: readonly {
    readonly path: string;
    readonly action: WorkspaceEditPlanningFileAction;
  }[];
}

export type WorkspaceEditPlanningClientTraceEvent =
  | {
    readonly type: 'step';
    readonly label: string;
    readonly content: string;
  }
  | {
    readonly type: 'workspace_edit_plan';
    readonly summary: string;
    readonly fileCount: number;
  };

export interface WorkspaceEditPlanningProgressSnapshot {
  readonly reasoningDelta: string;
  readonly clientTraceEvent: WorkspaceEditPlanningClientTraceEvent;
  readonly runTrace: PromptRunTraceIntent;
}

export class WorkspaceEditPlanningProgress {
  static started(input: {
    readonly runId: string;
    readonly workspacePath: string;
    readonly routeExecutionAuthority: unknown;
  }): WorkspaceEditPlanningProgressSnapshot {
    return {
      reasoningDelta: `요청을 분석해 워크스페이스(${input.workspacePath}) 안에 작성할 파일과 내용을 계획합니다.`,
      clientTraceEvent: {
        type: 'step',
        label: '워크스페이스 파일 작성 계획을 생성하는 중',
        content: input.workspacePath,
      },
      runTrace: {
        runId: input.runId,
        runKind: 'sub_agent',
        type: 'file_plan',
        status: 'running',
        summary: '워크스페이스 파일 작성 계획을 생성하는 중입니다.',
        detail: { routeExecutionAuthority: input.routeExecutionAuthority },
      },
    };
  }

  static completed(input: {
    readonly runId: string;
    readonly plan: WorkspaceEditPlanningPlan;
  }): WorkspaceEditPlanningProgressSnapshot {
    return {
      reasoningDelta: `\n계획: ${input.plan.summary}\n대상 파일: ${input.plan.files.map(file => `${file.action === 'create' ? '신규' : '수정'} ${file.path}`).join(', ')}`,
      clientTraceEvent: {
        type: 'workspace_edit_plan',
        summary: input.plan.summary,
        fileCount: input.plan.files.length,
      },
      runTrace: {
        runId: input.runId,
        runKind: 'sub_agent',
        type: 'file_plan',
        status: 'success',
        summary: `${input.plan.files.length}개 파일 작성 계획을 생성했습니다.`,
        detail: input.plan.files.map(file => ({ path: file.path, action: file.action })),
      },
    };
  }
}
