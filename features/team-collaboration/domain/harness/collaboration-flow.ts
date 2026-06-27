export type FlowLimits = {
  readonly triggerLimit: string;      // "승인된 이벤트만", "항상 허용"
  readonly contextLimit: string;      // "최근 산출물 + 핵심 결정만", "32k tokens"
  readonly maxSessionWait: string;    // "4시간", "없음"
  readonly maxCoordination: string;   // "3회", "제한 없음"
};

export const defaultFlowLimits: FlowLimits = {
  triggerLimit: '항상 허용',
  contextLimit: '최근 산출물 + 핵심 결정만',
  maxSessionWait: '없음',
  maxCoordination: '제한 없음',
};

export type AgentCollaborationFlow = {
  readonly id: string;
  readonly fromAgentId: string;    // features/agent-runtime AgentDefinition ID
  readonly toAgentId: string;
  readonly trigger: string;        // "PRD 섹션 승인 시"
  readonly handoff: string;        // "요구사항 + API 계약 + 보류 결정"
  readonly reviewGate: string;     // "코드 생성 전 확인"
  readonly conflictRule: string;   // "스펙 우선"
  readonly autoShare: boolean;
  readonly limits: FlowLimits;
};
