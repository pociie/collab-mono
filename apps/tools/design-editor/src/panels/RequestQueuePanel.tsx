import { useEffect, useMemo, useState } from 'react';
import { SettingsPanel } from '../design-system/SettingsPanel';
import { loadLiveSyncCommentDrafts } from '../live-sync/liveSyncCommentApi';
import {
  buildLiveSyncBatchDraftForSelection,
  matchLiveSyncDraftToSelection,
  type LiveSyncCommentDraft,
} from '../live-sync/liveSyncCommentDrafts';
import { publicComponentLabel, publicTargetLabel } from '../design-system/publicLabels';
import type { AiDesignVariant, VisibleControlGroup } from '../mcp/toolTypes';
import type { EditOperationHistoryItem } from '../preview/PreviewFrame';

export function RequestQueuePanel({
  editHistory,
  selectedGroup,
  selectedTargetId,
  selectedTargetLabel,
  selectedSelector,
  onEnqueueRequest,
  variants = [],
  variantBusy,
  secondaryOnly = false,
  onDraftSelected,
  onPreviewVariant,
  onDiscardVariant,
  onRevertEditOperation,
}: {
  editHistory: EditOperationHistoryItem[];
  selectedGroup: VisibleControlGroup | null;
  selectedTargetId?: string;
  selectedTargetLabel?: string;
  selectedSelector?: string;
  onEnqueueRequest(requestText: string, requestSourceNote?: string): Promise<void>;
  variants: AiDesignVariant[];
  variantBusy?: string;
  secondaryOnly?: boolean;
  onDraftSelected?(requestText: string, requestSourceNote?: string): void;
  onPreviewVariant(variant: AiDesignVariant): Promise<void>;
  onDiscardVariant(variant: AiDesignVariant): Promise<void>;
  onRevertEditOperation(operationId: string): void;
}) {
  const targetLabel = publicTargetLabel({
    componentLabel: selectedGroup
      ? publicComponentLabel(selectedGroup.nodeId, selectedGroup.label)
      : undefined,
    nodeId: selectedGroup?.nodeId,
    targetLabel: selectedTargetLabel,
  });
  const defaultRequestText = useMemo(
    () =>
      selectedGroup
        ? `${targetLabel}의 실제 런타임 데이터를 유지하면서 디자인 대안을 만들어줘.`
        : '디자인 요청을 대기열에 넣기 전에 컴포넌트를 선택하세요.',
    [selectedGroup, targetLabel],
  );
  const [requestText, setRequestText] = useState(defaultRequestText);
  const [requestSourceNote, setRequestSourceNote] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [commentDrafts, setCommentDrafts] = useState<LiveSyncCommentDraft[]>([]);
  const [commentDraftStatus, setCommentDraftStatus] =
    useState('캔버스 코멘트를 확인하지 않았습니다.');
  const [commentDraftLoading, setCommentDraftLoading] = useState(false);
  const commentDraftCards = useMemo(() => {
    return commentDrafts
      .map(draft => ({
        draft,
        match: matchLiveSyncDraftToSelection(draft, {
          nodeId: selectedGroup?.nodeId,
          label: selectedGroup?.label,
          targetId: selectedTargetId,
          targetLabel,
          selector: selectedSelector,
        }),
      }))
      .sort((left, right) => right.match.score - left.match.score);
  }, [
    commentDrafts,
    selectedGroup?.label,
    selectedGroup?.nodeId,
    selectedSelector,
    selectedTargetId,
    targetLabel,
  ]);
  const commentBatchDraft = useMemo(
    () =>
      buildLiveSyncBatchDraftForSelection(commentDrafts, {
        nodeId: selectedGroup?.nodeId,
        label: selectedGroup?.label,
        targetId: selectedTargetId,
        targetLabel,
        selector: selectedSelector,
      }),
    [
      commentDrafts,
      selectedGroup?.label,
      selectedGroup?.nodeId,
      selectedSelector,
      selectedTargetId,
      targetLabel,
    ],
  );

  useEffect(() => {
    setRequestText(defaultRequestText);
    setRequestSourceNote(undefined);
  }, [defaultRequestText]);

  const refreshCommentDrafts = async () => {
    setCommentDraftLoading(true);
    try {
      const drafts = await loadLiveSyncCommentDrafts();
      setCommentDrafts(drafts);
      setCommentDraftStatus(
        drafts.length ? `열린 캔버스 코멘트 ${drafts.length}건` : '열린 캔버스 코멘트가 없습니다.',
      );
    } catch (error) {
      setCommentDrafts([]);
      setCommentDraftStatus(error instanceof Error ? error.message : String(error));
    } finally {
      setCommentDraftLoading(false);
    }
  };

  useEffect(() => {
    void refreshCommentDrafts();
  }, []);

  return (
    <SettingsPanel
      eyebrow={secondaryOnly ? '디자인 컨텍스트' : 'AI 디자인 대기열'}
      title={secondaryOnly ? '코멘트 및 편집 이력' : '디자인 요청'}
    >
      {!secondaryOnly ? (
        <form
          className="prompt-queue-form"
          onSubmit={event => {
            event.preventDefault();
            if (!selectedGroup || busy) return;
            setBusy(true);
            void onEnqueueRequest(
              requestText.trim() || defaultRequestText,
              requestSourceNote,
            ).finally(() => {
              setBusy(false);
            });
          }}
        >
          <header>
            <div>
              <span>프롬프트 대상</span>
              <strong>{selectedGroup ? targetLabel : '선택된 컴포넌트 없음'}</strong>
            </div>
            <em>소스 승인 필요</em>
          </header>
          <textarea
            value={requestText}
            onChange={event => {
              setRequestText(event.currentTarget.value);
              setRequestSourceNote(undefined);
            }}
            rows={3}
            aria-label="디자인 편집 요청"
            placeholder="미리보기로 확인할 디자인 변경 내용을 입력하세요..."
          />
          <button type="submit" disabled={!selectedGroup || busy}>
            {busy ? '생성 중...' : '대안 생성'}
          </button>
        </form>
      ) : null}
      <section className="comment-draft-panel" aria-label="캔버스 코멘트 제안">
        <header>
          <div>
            <span>캔버스 코멘트</span>
            <strong>{commentDraftStatus}</strong>
          </div>
          <button
            type="button"
            disabled={commentDraftLoading}
            onClick={() => void refreshCommentDrafts()}
          >
            {commentDraftLoading ? '확인 중...' : '새로고침'}
          </button>
        </header>
        <button
          className="comment-batch-button"
          type="button"
          disabled={!selectedGroup || !commentBatchDraft}
          onClick={() => {
            if (commentBatchDraft) {
              setRequestText(commentBatchDraft.requestText);
              const note = `Queued from live-sync related-comment batch draft (${commentBatchDraft.count} comments for ${commentBatchDraft.targetHint}).`;
              setRequestSourceNote(note);
              onDraftSelected?.(commentBatchDraft.requestText, note);
            }
          }}
        >
          {commentBatchDraft ? `관련 코멘트 ${commentBatchDraft.count}건 묶기` : '관련 코멘트 묶기'}
        </button>
        {commentDraftCards.length ? (
          <div className="comment-draft-list">
            {commentDraftCards.map(({ draft, match }) => (
              <article key={draft.id} className="comment-draft-card">
                <div>
                  <span>{draft.targetHint}</span>
                  <strong>
                    {draft.title}
                    <small data-match={match.level}>{match.label}</small>
                  </strong>
                  <p>{draft.summary}</p>
                </div>
                <button
                  type="button"
                  disabled={!selectedGroup}
                  onClick={() => {
                    setRequestText(draft.requestText);
                    const note = `Queued from live-sync canvas comment draft (${draft.title}).`;
                    setRequestSourceNote(note);
                    onDraftSelected?.(draft.requestText, note);
                  }}
                >
                  프롬프트에 반영
                </button>
              </article>
            ))}
          </div>
        ) : (
          <p className="comment-draft-empty">
            코멘트 오버레이에서 남긴 열린 코멘트가 draft로 표시됩니다.
          </p>
        )}
      </section>
      {!secondaryOnly && variants.length ? (
        <div className="ai-variant-list" aria-label="AI 디자인 대안">
          {variants.map((variant, index) => (
            <article key={variant.id} className="ai-variant-card">
              <header>
                <div>
                  <span>대안 {index + 1}</span>
                  <strong>{variant.title}</strong>
                </div>
                <em>{variant.status}</em>
              </header>
              <p>{variant.summary}</p>
              <div className="target-chip-list">
                <span>스타일 변경 {variant.operations.length}개</span>
                <span>런타임 데이터 유지</span>
              </div>
              <footer>
                <button
                  type="button"
                  disabled={Boolean(variantBusy)}
                  onClick={() => void onPreviewVariant(variant)}
                >
                  {variantBusy === variant.id ? '미리보기 중...' : '미리보기'}
                </button>
                <button
                  type="button"
                  disabled={Boolean(variantBusy)}
                  onClick={() => void onDiscardVariant(variant)}
                >
                  폐기
                </button>
              </footer>
            </article>
          ))}
        </div>
      ) : !secondaryOnly ? (
        <div className="ai-variant-state" aria-label="AI 디자인 대안 상태">
          <strong>생성된 대안이 없습니다</strong>
          <span>
            컴포넌트를 선택하고 디자인 변경 내용을 입력하면 되돌릴 수 있는 미리보기 대안이
            생성됩니다.
          </span>
        </div>
      ) : null}
      <EditHistoryPanel history={editHistory} onRevertEditOperation={onRevertEditOperation} />
    </SettingsPanel>
  );
}

function EditHistoryPanel({
  history,
  onRevertEditOperation,
}: {
  history: EditOperationHistoryItem[];
  onRevertEditOperation(operationId: string): void;
}) {
  return (
    <section className="edit-history-panel" aria-label="요소 편집 이력">
      <header>
        <div>
          <span>편집 이력</span>
          <strong>
            {history.length ? `미리보기 변경 ${history.length}개` : '적용된 편집이 없습니다'}
          </strong>
        </div>
      </header>
      {history.length ? (
        <div className="edit-history-list">
          {history.map(item => (
            <article key={item.id} className="edit-history-card">
              <div>
                <strong>{item.label}</strong>
                <small>
                  {[item.detail, item.strategy ? `strategy: ${item.strategy}` : undefined]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
              </div>
              <button type="button" onClick={() => onRevertEditOperation(item.id)}>
                되돌리기
              </button>
            </article>
          ))}
        </div>
      ) : (
        <p className="edit-history-empty">
          요소 편집이나 시안 미리보기를 적용하면 이곳에서 개별 변경을 되돌릴 수 있습니다.
        </p>
      )}
    </section>
  );
}
