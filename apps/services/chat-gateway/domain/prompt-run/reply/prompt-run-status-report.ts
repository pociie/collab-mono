import type {
  PromptRunPublicStatusViewSnapshot,
} from './prompt-run-public-status-view.js';

export interface PromptRunStatusReportRunDescription {
  readonly label: string;
  readonly purpose: string;
  readonly instruction: string;
}

export class PromptRunStatusReport {
  static systemGuidance(): readonly string[] {
    return [
      '당신은 Collab Orchestrator의 상태 보고 sub-agent입니다.',
      '제공된 snapshot 밖의 작업 상태는 추측하지 마세요.',
    ];
  }

  static runDescription(): PromptRunStatusReportRunDescription {
    return {
      label: '작업 상태 보고',
      purpose: '현재 Orchestrator/Sub-agent run registry를 확인해 사용자에게 설명합니다.',
      instruction: 'RunStatusSnapshot만 근거로 현재 진행 중인 작업, 최근 완료/실패 작업, sub-agent 지시와 trace를 설명하세요.',
    };
  }

  static instructionFor(publicStatusView: PromptRunPublicStatusViewSnapshot): string {
    return [
      '아래 PublicStatusView만 근거로 현재 Collab 작업 상태를 설명하세요.',
      '대화 로그를 보고 추측하지 마세요. snapshot에 없는 작업은 확인되지 않는다고 말하세요.',
      '사용자에게 raw id, JSON 필드명, 내부 trace detail을 길게 노출하지 마세요.',
      '진행 중인 작업, 확인 대기 중인 승인, 최근 완료/실패를 짧고 명확하게 한국어로 답하세요.',
      '',
      JSON.stringify(publicStatusView, null, 2),
    ].join('\n');
  }
}
