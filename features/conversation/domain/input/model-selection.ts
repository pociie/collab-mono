// 협력 5: 입력 구성 — 세션 한정 모델 선택
// scope는 'session'으로 고정된다.
// 영구적인 모델 변경은 features/agent-runtime의 AgentDefinition 수정을 통해서만 가능하다.

export type ModelSelection = {
  readonly agentId: string;   // 어떤 에이전트의 모델인가
  readonly modelId: string;   // 선택된 모델 식별자
  readonly scope: 'session';  // 세션 한정 — 이번 채팅 세션에만 적용
};

export type ModelPreferenceSnapshot = {
  readonly agentId: string;
  readonly modelId: string;
  readonly defaultModelId: string;
  readonly scope: 'session';
  readonly override: boolean;
};

export class ModelPreference {
  private constructor(private readonly snapshot: ModelPreferenceSnapshot) {}

  static from(input: {
    readonly selection: ModelSelection;
    readonly defaultModelId: string;
  }): ModelPreference {
    return new ModelPreference({
      agentId: input.selection.agentId,
      modelId: input.selection.modelId,
      defaultModelId: input.defaultModelId,
      scope: input.selection.scope,
      override: input.selection.modelId !== input.defaultModelId,
    });
  }

  isOverride(): boolean {
    return this.snapshot.override;
  }

  toSnapshot(): ModelPreferenceSnapshot {
    return { ...this.snapshot };
  }
}

export class SelectedModel {
  private constructor(private readonly selection: ModelSelection) {}

  static forSession(agentId: string, modelId: string): SelectedModel {
    return new SelectedModel({
      agentId,
      modelId,
      scope: 'session',
    });
  }

  static fromSnapshot(selection: ModelSelection): SelectedModel {
    return new SelectedModel({ ...selection });
  }

  preferenceAgainst(defaultModelId: string): ModelPreference {
    return ModelPreference.from({
      selection: this.selection,
      defaultModelId,
    });
  }

  isDifferentFrom(defaultModelId: string): boolean {
    return this.preferenceAgainst(defaultModelId).isOverride();
  }

  toSnapshot(): ModelSelection {
    return { ...this.selection };
  }
}

// 비즈니스 이벤트 — "에이전트 모델이 세션 한정으로 선택됨"
export const modelSelected = (agentId: string, modelId: string): ModelSelection => ({
  ...SelectedModel.forSession(agentId, modelId).toSnapshot(),
});

/**
 * @deprecated Use `SelectedModel.fromSnapshot(selection).preferenceAgainst()`
 * for domain collaboration. Kept for snapshot compatibility.
 */
export const isNonDefaultModel = (
  selection: ModelSelection,
  defaultModelId: string,
): boolean => SelectedModel.fromSnapshot(selection).isDifferentFrom(defaultModelId);
