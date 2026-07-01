import type {
  PromptRunPromptFileAttachment,
  PromptRunPromptHistoryEntry,
} from '../support/prompt-run-prompt-material.js';

export interface WorkspaceEditPlanningAgent {
  readonly id: string;
  readonly name?: string;
}

export interface WorkspaceEditPlanningClaim {
  readonly agent?: {
    readonly agent: WorkspaceEditPlanningAgent;
  };
}

export interface WorkspaceEditPlanningDescription {
  readonly label: string;
  readonly purpose: string;
}

export interface WorkspaceEditPlanningInstructionInput {
  readonly content: string;
  readonly workspacePath: string;
  readonly history: readonly PromptRunPromptHistoryEntry[];
  readonly renderedContext?: string;
  readonly attachments?: readonly PromptRunPromptFileAttachment[];
}

export interface WorkspaceEditPlanningStructuredOutputSchema {
  readonly [key: string]: unknown;
  readonly type: 'object';
  readonly additionalProperties: false;
  readonly required: readonly ['summary', 'files'];
  readonly properties: {
    readonly summary: { readonly type: 'string' };
    readonly files: {
      readonly type: 'array';
      readonly maxItems: 24;
      readonly items: {
        readonly type: 'object';
        readonly additionalProperties: false;
        readonly required: readonly ['path', 'action', 'content'];
        readonly properties: {
          readonly path: { readonly type: 'string' };
          readonly action: { readonly type: 'string'; readonly enum: readonly ['create', 'update'] };
          readonly content: { readonly type: 'string' };
        };
      };
    };
    readonly verification: {
      readonly type: 'array';
      readonly items: { readonly type: 'string' };
    };
  };
}

export class WorkspaceEditPlanning {
  private constructor(private readonly claim: WorkspaceEditPlanningClaim) {}

  static from(claim: WorkspaceEditPlanningClaim): WorkspaceEditPlanning {
    return new WorkspaceEditPlanning(claim);
  }

  static structuredOutputSchema(): WorkspaceEditPlanningStructuredOutputSchema {
    return {
      type: 'object',
      additionalProperties: false,
      required: ['summary', 'files'],
      properties: {
        summary: { type: 'string' },
        files: {
          type: 'array',
          maxItems: 24,
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['path', 'action', 'content'],
            properties: {
              path: { type: 'string' },
              action: { type: 'string', enum: ['create', 'update'] },
              content: { type: 'string' },
            },
          },
        },
        verification: {
          type: 'array',
          items: { type: 'string' },
        },
      },
    };
  }

  static instructionFor(input: WorkspaceEditPlanningInstructionInput): string {
    const history = input.history.slice(-8)
      .map(message => `${message.role === 'assistant' ? 'assistant' : 'user'}:\n${message.content}`)
      .join('\n\n');
    const attachments = (input.attachments ?? []).map((attachment, index) => [
      `[첨부 ${index + 1}] ${attachment.name}`,
      `path: ${attachment.path}`,
      attachment.content ? `content:\n${attachment.content}` : '',
    ].filter(Boolean).join('\n')).join('\n\n');

    return [
      `워크스페이스 루트: ${input.workspacePath}`,
      '',
      '사용자 요청을 실제 파일 생성/수정 계획으로 변환하세요.',
      '반드시 워크스페이스 루트 기준 상대 경로를 사용하세요.',
      'README와 예제 코드는 사용자가 바로 실행하거나 읽을 수 있도록 완성된 내용으로 작성하세요.',
      '설명만 하지 말고 생성해야 할 모든 파일의 전체 content를 files 배열에 포함하세요.',
      '',
      history ? `[최근 대화]\n${history}` : '',
      input.renderedContext ?? '',
      attachments ? `[첨부 파일]\n${attachments}` : '',
      `[사용자 요청]\n${input.content}`,
    ].filter(Boolean).join('\n\n');
  }

  description(): WorkspaceEditPlanningDescription {
    if (!this.claim.agent) {
      return {
        label: '워크스페이스 파일 작성',
        purpose: '사용자 요청을 파일 생성/수정 계획으로 변환하고 런타임이 적용할 산출물을 준비합니다.',
      };
    }
    const agent = this.claim.agent.agent;
    const agentName = agent.name ?? agent.id;
    return {
      label: agent.name ?? '워크스페이스 파일 작성',
      purpose: `${agentName}가 요청을 파일 생성/수정 계획으로 변환합니다.`,
    };
  }
}
