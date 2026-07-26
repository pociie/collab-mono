import { useEffect, useMemo, useState } from 'react';
import type { ModulePriorityView, ObserverViewModel } from '../../observerModel';
import { refactorRecommendations } from './investigationUtils';

const LOCAL_REFACTOR_QUEUE_KEY = 'agent-runtime-observer.refactor-task-candidates';

export function RefactorRecommendations({
  viewModel,
  selectedModule,
  searchQuery,
}: {
  viewModel: ObserverViewModel;
  selectedModule?: ModulePriorityView;
  searchQuery?: string;
}) {
  const [showAll, setShowAll] = useState(false);
  const [queuedTaskIds, setQueuedTaskIds] = useState<Set<string>>(() => new Set());
  const [queueHydrated, setQueueHydrated] = useState(false);
  const recommendations = useMemo(
    () => filterRecommendations(refactorRecommendations(viewModel, selectedModule), searchQuery),
    [searchQuery, selectedModule, viewModel],
  );
  const visibleRecommendations = showAll ? recommendations : recommendations.slice(0, 3);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(LOCAL_REFACTOR_QUEUE_KEY);
      if (stored) setQueuedTaskIds(new Set(JSON.parse(stored) as string[]));
    } catch {
      setQueuedTaskIds(new Set());
    } finally {
      setQueueHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!queueHydrated) return;
    window.localStorage.setItem(LOCAL_REFACTOR_QUEUE_KEY, JSON.stringify([...queuedTaskIds]));
  }, [queueHydrated, queuedTaskIds]);

  return (
    <section
      id="refactor-recommendations"
      className="panel recommendations-panel"
      data-component="refactor-recommendations"
      aria-labelledby="recommendations-title"
    >
      <div className="recommendation-panel-header" data-component="recommendation-panel-header">
        <div>
          <p id="recommendations-title" className="section-kicker">
            리팩터링 추천
          </p>
          <h2 className="sr-only">다음 행동 후보</h2>
        </div>
        <span>AI 제안</span>
      </div>
      <div className="recommendation-list" data-component="recommendation-list">
        {visibleRecommendations.length === 0 ? (
          <div className="empty-state compact">
            <strong>추천 검색 결과가 없습니다.</strong>
            <p>module, trace, coordination, recommendation text와 일치하는 항목이 없습니다.</p>
          </div>
        ) : (
          visibleRecommendations.map((recommendation, index) => {
            const taskId = recommendationTaskId(recommendation);
            const queued = queuedTaskIds.has(taskId);
            return (
              <article
                key={`${recommendation.label}-${recommendation.title}-${index}`}
                className={`recommendation-card tone-${recommendation.tone}`}
                data-component="recommendation-card"
                data-task-queued={queued}
              >
                <div className="recommendation-card-head" data-component="recommendation-card-head">
                  <span
                    className="recommendation-icon"
                    data-component="recommendation-icon"
                    aria-hidden="true"
                  >
                    <svg viewBox="0 0 16 16" focusable="false" aria-hidden="true">
                      <rect x="4.5" y="4.5" width="7" height="7" rx="1.4" />
                      <path d="M6.5 8h3" />
                    </svg>
                  </span>
                  <div
                    className="recommendation-title-block"
                    data-component="recommendation-title-block"
                  >
                    <span className="sr-only" data-slot="recommendation-label">
                      {recommendation.label}
                    </span>
                    <strong data-slot="recommendation-title">{recommendation.title}</strong>
                  </div>
                  <button
                    type="button"
                    className={
                      queued
                        ? 'control-button recommendation-action active'
                        : 'control-button recommendation-action'
                    }
                    data-slot="recommendation-action"
                    aria-pressed={queued}
                    aria-label={`${recommendation.title} ${queued ? '로컬 작업 후보에서 제거' : '로컬 작업 후보로 등록'}`}
                    onClick={() => {
                      setQueuedTaskIds(current => {
                        const next = new Set(current);
                        if (next.has(taskId)) next.delete(taskId);
                        else next.add(taskId);
                        return next;
                      });
                    }}
                  >
                    <svg viewBox="0 0 16 16" focusable="false" aria-hidden="true">
                      {queued ? (
                        <path d="M3.5 8.2 6.5 11l6-6" />
                      ) : (
                        <>
                          <path d="M8 3.5v9" />
                          <path d="M3.5 8h9" />
                        </>
                      )}
                    </svg>
                    <span>{queued ? '등록됨' : '큐 등록'}</span>
                  </button>
                </div>
                <div className="recommendation-card-body" data-component="recommendation-card-body">
                  <div
                    className="recommendation-meta"
                    data-component="recommendation-meta"
                    aria-label="추천 영향도와 작업량"
                  >
                    <span data-slot="recommendation-impact">
                      영향도 <strong>{recommendation.impact}</strong>
                    </span>
                    <span data-slot="recommendation-effort">
                      작업량 <strong>{recommendation.effort}</strong>
                    </span>
                  </div>
                  <p data-slot="recommendation-rationale" title={recommendation.rationale}>
                    {recommendation.rationale}
                  </p>
                  <span className="evidence-count" data-slot="recommendation-evidence-count">
                    {recommendation.evidenceRefs.length}개 근거
                  </span>
                </div>
              </article>
            );
          })
        )}
      </div>
      <p className="recommendation-queue-status" aria-live="polite">
        {queuedTaskIds.size > 0
          ? `${queuedTaskIds.size}개 작업 후보가 브라우저 로컬 큐에 저장되었습니다.`
          : '작업 후보를 선택하면 브라우저 로컬 큐에 저장됩니다.'}
      </p>
      {recommendations.length > 3 && (
        <button
          type="button"
          className="panel-footer-action"
          onClick={() => setShowAll(current => !current)}
        >
          {showAll ? '추천 접기' : '전체 추천 보기 →'}
        </button>
      )}
    </section>
  );
}

function recommendationTaskId(recommendation: ReturnType<typeof refactorRecommendations>[number]) {
  return `${recommendation.label}:${recommendation.title}:${recommendation.evidenceRefs.join('|')}`;
}

function filterRecommendations(
  recommendations: ReturnType<typeof refactorRecommendations>,
  query: string | undefined,
) {
  const normalized = query?.trim().toLowerCase();
  if (!normalized) return recommendations;
  return recommendations.filter(recommendation =>
    [
      recommendation.label,
      recommendation.title,
      recommendation.impact,
      recommendation.effort,
      recommendation.rationale,
      ...recommendation.evidenceRefs,
    ].some(value => value.toLowerCase().includes(normalized)),
  );
}
