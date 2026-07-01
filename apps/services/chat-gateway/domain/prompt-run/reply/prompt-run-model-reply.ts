export interface PromptRunModelReplyAgent {
  readonly id: string;
  readonly name?: string;
}

export interface PromptRunModelReplyClaim {
  readonly agent?: {
    readonly agent: PromptRunModelReplyAgent;
  };
  readonly workAreaIds: readonly string[];
}

export interface PromptRunModelReplyDescription {
  readonly label: string;
  readonly purpose: string;
}

export class PromptRunModelReply {
  private constructor(private readonly claim: PromptRunModelReplyClaim) {}

  static from(claim: PromptRunModelReplyClaim): PromptRunModelReply {
    return new PromptRunModelReply(claim);
  }

  description(): PromptRunModelReplyDescription {
    if (!this.claim.agent) {
      return {
        label: '모델 응답 생성',
        purpose: '사용자 요청과 명시 컨텍스트를 바탕으로 답변을 생성합니다.',
      };
    }
    const agent = this.claim.agent.agent;
    const agentName = agent.name ?? agent.id;
    const workArea = this.claim.workAreaIds.join(', ') || '일반';
    return {
      label: agent.name ?? '모델 응답 생성',
      purpose: `${agentName}가 ${workArea} 범주의 요청을 처리합니다.`,
    };
  }
}
