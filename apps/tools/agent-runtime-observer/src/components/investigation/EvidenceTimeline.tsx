import { useMemo, useState } from 'react';
import type { ModulePriorityView, ObserverData, RunTraceEvent } from '../../observerModel';
import {
  EmptyState,
  relatedEvents,
  timelineEventPresentation,
  toneFromTraceStatus,
} from './investigationUtils';

export function EvidenceTimeline({
  events,
  selectedModule,
  sourceMode,
  sourceLabel,
  searchQuery,
  totalEventCount,
  hasStaticModules,
}: {
  events: RunTraceEvent[];
  selectedModule?: ModulePriorityView;
  sourceMode: ObserverData['sourceMode'];
  sourceLabel: string;
  searchQuery: string;
  totalEventCount: number;
  hasStaticModules: boolean;
}) {
  const [activeKinds, setActiveKinds] = useState<Record<EvidenceKind, boolean>>({
    runtime: true,
    static: true,
    inspection: true,
  });
  const [showAll, setShowAll] = useState(false);
  const [rawEventId, setRawEventId] = useState<string | undefined>();
  const enabledKindCount = Object.values(activeKinds).filter(Boolean).length;
  const filteredEvents = useMemo(
    () => events.filter(event => activeKinds[evidenceKind(event)]),
    [activeKinds, events],
  );
  const related = [...relatedEvents(filteredEvents, selectedModule)].sort((a, b) => b.ts - a.ts);
  const relatedIds = new Set(related.map(event => event.id));
  const backfilledEvents = [
    ...related,
    ...filteredEvents.filter(event => !relatedIds.has(event.id)).sort((a, b) => b.ts - a.ts),
  ];
  const visibleEvents = showAll ? backfilledEvents : backfilledEvents.slice(0, 5);
  const remainingEventCount = Math.max(related.length, backfilledEvents.length);
  const rawEvent = rawEventId ? backfilledEvents.find(event => event.id === rawEventId) : undefined;

  return (
    <section
      id="evidence-timeline"
      className="panel evidence-timeline-panel"
      data-component="evidence-timeline"
      aria-labelledby="evidence-timeline-title"
    >
      <div className="timeline-panel-header" data-component="evidence-timeline-header">
        <div>
          <p id="evidence-timeline-title" className="section-kicker">
            근거 타임라인
          </p>
          <span>
            {selectedModule
              ? `${selectedModule.name} 관련 근거`
              : `${filteredEvents.length}개 런타임 이벤트`}
          </span>
        </div>
        <div className="evidence-toolbar" data-component="evidence-toolbar" aria-label="근거 필터">
          <button
            type="button"
            className={enabledKindCount === 3 ? 'filter-button active' : 'filter-button'}
            data-component="evidence-filter-button"
            aria-pressed={enabledKindCount === 3}
            onClick={() => {
              setActiveKinds({ runtime: true, static: true, inspection: true });
              setShowAll(false);
            }}
          >
            전체 신호
          </button>
          {(['runtime', 'static', 'inspection'] as EvidenceKind[]).map(kind => (
            <label key={kind} data-component="evidence-filter-toggle">
              <input
                type="checkbox"
                checked={activeKinds[kind]}
                onChange={event => {
                  setActiveKinds(current => ({ ...current, [kind]: event.target.checked }));
                  setShowAll(false);
                }}
              />{' '}
              {evidenceKindLabel(kind)}
            </label>
          ))}
        </div>
      </div>
      {visibleEvents.length === 0 ? (
        <EmptyState
          title={
            evidenceEmptyCopy({
              sourceMode,
              sourceLabel,
              searchQuery,
              totalEventCount,
              hasStaticModules,
              enabledKindCount,
            }).title
          }
          description={
            evidenceEmptyCopy({
              sourceMode,
              sourceLabel,
              searchQuery,
              totalEventCount,
              hasStaticModules,
              enabledKindCount,
            }).description
          }
          compact
        />
      ) : (
        <>
          <ol className="evidence-list" data-component="evidence-list">
            {visibleEvents.map(event => {
              const presentation = timelineEventPresentation(event);
              return (
                <li
                  key={event.id}
                  className={`evidence-row tone-${toneFromTraceStatus(event.status, event.type)}`}
                  data-component="evidence-row"
                >
                  <span
                    className="event-marker"
                    data-component="evidence-row-marker"
                    aria-hidden="true"
                  />
                  <span className="event-source" data-slot="event-source">
                    {presentation.sourceLabel}
                  </span>
                  <div className="event-main" data-component="evidence-row-main">
                    <div className="event-title-line" data-component="evidence-row-title-line">
                      <strong data-slot="event-title">{presentation.title}</strong>
                      <time data-slot="event-time">{presentation.timeLabel}</time>
                    </div>
                    <p data-slot="event-summary">{presentation.summary}</p>
                  </div>
                  <button
                    type="button"
                    className={
                      rawEventId === event.id
                        ? 'evidence-json-action active'
                        : 'evidence-json-action'
                    }
                    aria-pressed={rawEventId === event.id}
                    aria-label={`${presentation.title} 원본 JSON 전환`}
                    onClick={() =>
                      setRawEventId(current => (current === event.id ? undefined : event.id))
                    }
                  >
                    JSON
                  </button>
                </li>
              );
            })}
          </ol>
          {rawEvent && (
            <details className="evidence-raw-drawer" open data-component="evidence-raw-json-drawer">
              <summary>원본 근거 JSON</summary>
              <pre>{JSON.stringify(rawEvent, null, 2)}</pre>
            </details>
          )}
          {remainingEventCount > visibleEvents.length && (
            <button type="button" className="panel-footer-action" onClick={() => setShowAll(true)}>
              더 보기 →
            </button>
          )}
          {showAll && remainingEventCount > 5 && (
            <button type="button" className="panel-footer-action" onClick={() => setShowAll(false)}>
              접기
            </button>
          )}
        </>
      )}
    </section>
  );
}

type EvidenceKind = 'runtime' | 'static' | 'inspection';

function evidenceKind(event: RunTraceEvent): EvidenceKind {
  const text = `${event.type} ${event.summary}`.toLowerCase();
  if (
    text.includes('static') ||
    text.includes('module') ||
    text.includes('refactor') ||
    text.includes('cycle') ||
    text.includes('hotspot')
  )
    return 'static';
  if (
    text.includes('context') ||
    text.includes('inspection') ||
    text.includes('sufficiency') ||
    text.includes('confidence')
  )
    return 'inspection';
  return 'runtime';
}

function evidenceKindLabel(kind: EvidenceKind) {
  if (kind === 'runtime') return 'Runtime';
  if (kind === 'static') return 'Static';
  return 'Inspection';
}

function evidenceEmptyCopy({
  sourceMode,
  sourceLabel,
  searchQuery,
  totalEventCount,
  hasStaticModules,
  enabledKindCount,
}: {
  sourceMode: ObserverData['sourceMode'];
  sourceLabel: string;
  searchQuery: string;
  totalEventCount: number;
  hasStaticModules: boolean;
  enabledKindCount: number;
}) {
  if (enabledKindCount === 0) {
    return {
      title: '선택된 evidence 유형이 없습니다.',
      description:
        'Runtime, Static, Inspection 중 하나 이상을 선택하면 timeline을 다시 표시합니다.',
    };
  }
  if (searchQuery.trim() && totalEventCount > 0) {
    return {
      title: '검색 조건과 일치하는 evidence가 없습니다.',
      description:
        '현재 trace는 로드되어 있지만 module, run id, event summary가 검색어와 일치하지 않습니다.',
    };
  }
  if (sourceLabel === 'No workspace reports found') {
    return {
      title: 'workspace evidence report가 없습니다.',
      description:
        '선택한 workspace에서 context-evidence report를 찾지 못해 timeline을 비워 두었습니다.',
    };
  }
  if (sourceMode === 'static-report' || hasStaticModules) {
    return {
      title: '정적 리포트만 로드되었습니다.',
      description:
        'runtime trace는 수집되지 않았습니다. chat socket을 연결하거나 runtime/context report를 import하세요.',
    };
  }
  if (sourceMode === 'empty') {
    return {
      title: '표시할 evidence가 없습니다.',
      description:
        'workspace report 분석, runtime JSON import, 또는 live socket 연결 후 시간순 evidence가 표시됩니다.',
    };
  }
  return {
    title: '표시할 evidence가 없습니다.',
    description: '현재 소스에 trace event가 포함되어 있지 않습니다.',
  };
}
