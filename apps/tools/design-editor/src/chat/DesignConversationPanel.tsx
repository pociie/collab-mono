import { useId, type FormEvent } from 'react';
import {
  designConversationActionState,
  type DesignConversationGenerationState,
  type DesignConversationHydrationState,
  type DesignConversationTransportState,
} from './designConversationViewModel';

export type DesignConversationMessageState =
  | 'queued'
  | 'streaming'
  | 'completed'
  | 'unavailable'
  | 'failed'
  | 'cancelled';

export interface DesignConversationMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  state: DesignConversationMessageState;
  createdAt?: number;
}

export interface DesignConversationTarget {
  id: string;
  label: string;
  kind?: string;
  compatible: boolean;
}

export interface DesignConversationPanelProps {
  messages: readonly DesignConversationMessage[];
  draft: string;
  target?: DesignConversationTarget | null;
  hydrationState?: DesignConversationHydrationState;
  transportState: DesignConversationTransportState;
  generationState: DesignConversationGenerationState;
  statusMessage?: string;
  onDraftChange(value: string): void;
  onSendMessage(value: string): void | Promise<void>;
  onGenerateConcepts(value: string): void | Promise<void>;
  onRetry?(): void | Promise<void>;
  interruptedRecoveryAvailable?: boolean;
  recoveryPending?: boolean;
  onRecoverInterrupted?(): void | Promise<void>;
}

export function DesignConversationPanel({
  messages,
  draft,
  target,
  hydrationState = 'ready',
  transportState,
  generationState,
  statusMessage,
  onDraftChange,
  onSendMessage,
  onGenerateConcepts,
  onRetry,
  interruptedRecoveryAvailable = false,
  recoveryPending = false,
  onRecoverInterrupted,
}: DesignConversationPanelProps) {
  const titleId = useId();
  const guidanceId = useId();
  const composerId = useId();
  const actionState = designConversationActionState({
    draft,
    hydrationState,
    transportState,
    generationState,
    targetSelected: Boolean(target),
    targetCompatible: target?.compatible ?? false,
  });
  const busy =
    transportState === 'connecting' ||
    generationState === 'planning' ||
    generationState === 'generating' ||
    messages.some(message => message.state === 'queued' || message.state === 'streaming');
  const retryVisible =
    Boolean(onRetry) &&
    (transportState === 'failed' ||
      transportState === 'unavailable' ||
      generationState === 'failed');

  const submitMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!actionState.canSendMessage) return;
    void onSendMessage(draft.trim());
  };

  return (
    <section className="design-conversation-panel" aria-labelledby={titleId}>
      <header className="design-conversation-panel__header">
        <div>
          <span>Design conversation</span>
          <h2 id={titleId}>디자인 대화</h2>
        </div>
        <span
          className="design-conversation-panel__target"
          data-compatible={target?.compatible ?? false}
        >
          {target
            ? `${target.label}${target.kind ? ` · ${target.kind}` : ''}`
            : '선택 없음 · 일반 디자인 대화 가능'}
        </span>
      </header>

      <div
        className="design-conversation-panel__messages"
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        aria-busy={busy}
        aria-label="디자인 대화 메시지"
      >
        {messages.length ? (
          messages.map(message => (
            <article
              className="design-conversation-message"
              data-role={message.role}
              data-state={message.state}
              key={message.id}
            >
              <span>
                {message.role === 'user'
                  ? '나'
                  : message.role === 'assistant'
                    ? '디자인 파트너'
                    : '시스템'}
              </span>
              <p>{message.content}</p>
              {message.state === 'streaming' ? <small>응답 작성 중</small> : null}
            </article>
          ))
        ) : (
          <p className="design-conversation-panel__empty">
            디자인 목표, 유지할 정보, 피하고 싶은 방향을 대화로 정리해 보세요.
          </p>
        )}
      </div>

      <div className="design-conversation-panel__status" role="status" aria-live="polite">
        <span>{statusMessage ?? actionState.messageGuidance}</span>
        {retryVisible ? (
          <button type="button" onClick={() => void onRetry?.()}>
            다시 연결
          </button>
        ) : null}
        {interruptedRecoveryAvailable && onRecoverInterrupted ? (
          <button
            type="button"
            disabled={recoveryPending}
            onClick={() => void onRecoverInterrupted()}
          >
            {recoveryPending ? '중단된 대화 정리 중…' : '중단된 대화 다시 시도'}
          </button>
        ) : null}
      </div>

      <form className="design-conversation-panel__composer" onSubmit={submitMessage}>
        <label htmlFor={composerId}>디자인 메시지</label>
        <textarea
          id={composerId}
          value={draft}
          rows={4}
          placeholder="예: 현재 데이터를 유지하면서 더 빠르게 훑을 수 있는 방향을 함께 찾아줘."
          onChange={event => onDraftChange(event.currentTarget.value)}
        />
        <p id={guidanceId}>{actionState.generationGuidance}</p>
        <div className="design-conversation-panel__actions">
          <button type="submit" disabled={!actionState.canSendMessage}>
            메시지 보내기
          </button>
          <button
            type="button"
            className="design-conversation-panel__generate"
            aria-describedby={guidanceId}
            disabled={!actionState.canGenerateConcepts}
            onClick={() => void onGenerateConcepts(draft.trim())}
          >
            {generationState === 'planning' || generationState === 'generating'
              ? '시안 준비 중…'
              : '시안 만들기'}
          </button>
        </div>
      </form>
    </section>
  );
}
