// 협력 5: 입력 구성 — 세션 한정 모델 선택
// scope는 'session'으로 고정된다.
// 영구적인 모델 변경은 features/agent-runtime의 AgentDefinition 수정을 통해서만 가능하다.

export type ModelSelection = {
  readonly agentId: string;   // 어떤 에이전트의 모델인가
  readonly modelId: string;   // 선택된 모델 식별자
  readonly scope: 'session';  // 세션 한정 — 이번 채팅 세션에만 적용
};

// 비즈니스 이벤트 — "에이전트 모델이 세션 한정으로 선택됨"
export const modelSelected = (agentId: string, modelId: string): ModelSelection => ({
  agentId,
  modelId,
  scope: 'session',
});

// 이 선택이 기본 모델과 다른 선택인지 (UI에서 오버라이드 표시 여부 판단)
export const isNonDefaultModel = (
  selection: ModelSelection,
  defaultModelId: string,
): boolean => selection.modelId !== defaultModelId;
