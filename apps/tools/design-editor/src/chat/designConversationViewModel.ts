export type DesignConversationTransportState =
  | 'idle'
  | 'connecting'
  | 'ready'
  | 'unavailable'
  | 'failed';

export type DesignConversationHydrationState = 'loading' | 'ready' | 'failed';

export type DesignConversationGenerationState =
  | 'idle'
  | 'planning'
  | 'generating'
  | 'completed'
  | 'unavailable'
  | 'failed'
  | 'cancelled';

export interface DesignConversationActionInput {
  draft: string;
  hydrationState?: DesignConversationHydrationState;
  transportState: DesignConversationTransportState;
  generationState: DesignConversationGenerationState;
  targetSelected: boolean;
  targetCompatible: boolean;
}

export interface DesignConversationActionState {
  canSendMessage: boolean;
  canGenerateConcepts: boolean;
  generationGuidance: string;
  messageGuidance: string;
}

export function designConversationActionState(
  input: DesignConversationActionInput,
): DesignConversationActionState {
  const hasDraft = input.draft.trim().length > 0;
  const conversationHydrated = (input.hydrationState ?? 'ready') === 'ready';
  const transportReady = input.transportState === 'ready' || input.transportState === 'idle';
  const conversationBusy =
    input.transportState === 'connecting' ||
    input.generationState === 'planning' ||
    input.generationState === 'generating';
  const canSendMessage = hasDraft && conversationHydrated && transportReady && !conversationBusy;
  const canGenerateConcepts =
    hasDraft &&
    conversationHydrated &&
    input.targetSelected &&
    input.targetCompatible &&
    transportReady &&
    !conversationBusy;

  return {
    canSendMessage,
    canGenerateConcepts,
    generationGuidance: generationGuidance(input),
    messageGuidance: messageGuidance(input.hydrationState ?? 'ready', input.transportState),
  };
}

function generationGuidance(input: DesignConversationActionInput): string {
  if ((input.hydrationState ?? 'ready') !== 'ready') {
    return '대화 이력을 동기화한 뒤 시안을 만들 수 있습니다.';
  }
  if (!input.targetSelected) {
    return '일반 디자인 대화는 계속할 수 있습니다. 시안을 만들려면 캔버스에서 대상을 선택하세요.';
  }
  if (!input.targetCompatible) {
    return '현재 선택은 이 시안 생성 범위와 호환되지 않습니다. 지원되는 대상을 선택하세요.';
  }
  if (input.generationState === 'planning' || input.generationState === 'generating') {
    return '시안 계획을 준비하고 있습니다.';
  }
  if (input.generationState === 'unavailable') {
    return '참고 이미지 생성은 현재 사용할 수 없습니다. 대화와 실행 가능한 시안은 계속 사용할 수 있습니다.';
  }
  if (input.generationState === 'failed') {
    return '시안 생성에 실패했습니다. 요청 내용을 확인한 뒤 다시 시도하세요.';
  }
  if (input.generationState === 'cancelled') {
    return '시안 생성이 취소되었습니다. 준비되면 다시 요청할 수 있습니다.';
  }
  return '현재 선택과 대화 내용을 사용해 되돌릴 수 있는 시안을 만듭니다.';
}

function messageGuidance(
  hydrationState: DesignConversationHydrationState,
  state: DesignConversationTransportState,
): string {
  if (hydrationState === 'loading') return '저장된 대화 이력과 revision을 동기화하고 있습니다.';
  if (hydrationState === 'failed') {
    return '대화 이력을 동기화하지 못했습니다. 새로고침한 뒤 다시 시도하세요.';
  }
  if (state === 'connecting') return '대화 연결을 준비하고 있습니다.';
  if (state === 'unavailable') return '대화 연결을 사용할 수 없습니다.';
  if (state === 'failed') return '대화 연결에 실패했습니다. 다시 시도하세요.';
  return '대화와 미리보기는 소스를 변경하지 않습니다.';
}
