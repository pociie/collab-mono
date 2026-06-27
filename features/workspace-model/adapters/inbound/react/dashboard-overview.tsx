import { Fragment } from 'react';
import type { CSSProperties } from 'react';
import type {
  DashboardDocumentBlockView,
  WorkspaceDashboardOverviewView,
} from '../../../application/ports/outbound/dashboard-overview-reader.js';
import type { BlockRenderer } from '../../../application/ports/outbound/document-viewer-plugin.js';
import type { ReactNode } from 'react';

function formatDueDate(date: string): string {
  if (!date) return '미정';
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat('ko-KR', {
    month: 'short',
    day: 'numeric',
  }).format(parsed);
}

function dueDateDistance(date: string): string {
  if (!date) return '마감 미정';
  const due = new Date(`${date}T00:00:00`);
  if (Number.isNaN(due.getTime())) return '마감일';

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((due.getTime() - today.getTime()) / 86_400_000);
  if (diff === 0) return '오늘 마감';
  if (diff === 1) return '내일 마감';
  if (diff > 1) return `D-${diff}`;
  return `${Math.abs(diff)}일 지남`;
}

function InlineExtractAction({ block }: { block: DashboardDocumentBlockView }) {
  if (block.extracted) {
    return <span className="rsc-document-viewer__extracted">✓ 추출 완료</span>;
  }
  if (!block.candidate) return null;
  return (
    <button
      type="button"
      className="rsc-document-viewer__extract-btn"
      data-inline-extract-anchor-id={block.id}
      aria-label="이 문단에서 미션 추출"
    >
      미션 추출
    </button>
  );
}

function DocumentBlock({ block }: { block: DashboardDocumentBlockView }) {
  switch (block.type) {
    case 'h1':
      return <h1 className="rsc-document-viewer__h1">{block.text}</h1>;
    case 'h2':
      return <h2 className="rsc-document-viewer__h2">{block.text}</h2>;
    case 'bullet':
      return (
        <div className="rsc-document-viewer__line" data-candidate={block.candidate ? 'true' : 'false'}>
          <div className="rsc-document-viewer__bullet">
            <span>•</span>
            <p>{block.text}</p>
          </div>
          <InlineExtractAction block={block} />
        </div>
      );
    case 'callout':
      return (
        <div className="rsc-document-viewer__callout" data-tone={block.tone}>
          <span>{block.icon ?? '✦'}</span>
          <p>{block.text}</p>
        </div>
      );
    case 'todo':
      return (
        <div
          className="rsc-document-viewer__todo"
          data-candidate={block.candidate ? 'true' : 'false'}
          data-extracted={block.extracted ? 'true' : 'false'}
        >
          <span data-checked={block.checked ? 'true' : 'false'}>{block.checked ? '✓' : ''}</span>
          <p>{block.text}</p>
          <InlineExtractAction block={block} />
        </div>
      );
    case 'code':
      return <pre className="rsc-document-viewer__code">{block.text}</pre>;
    default:
      return (
        <div className="rsc-document-viewer__line" data-candidate={block.candidate ? 'true' : 'false'}>
          <p className="rsc-document-viewer__paragraph">{block.text}</p>
          <InlineExtractAction block={block} />
        </div>
      );
  }
}

const asReactNode = (node: unknown): ReactNode => node as ReactNode;

export function DashboardDocumentBoard({ overview }: { overview: WorkspaceDashboardOverviewView }) {
  return (
    <div className="rsc-document-board">
      <header className="rsc-document-board__intro">
        <div>
          <strong>문서 대시보드</strong>
          <p>A/B/C 보기에서 흐름을 확인하고 문서 근거에서 Mission을 추출합니다.</p>
        </div>
        <div className="rsc-document-board__filters">
          <button type="button" data-active="true">
            카테고리
          </button>
          <button type="button">출처별</button>
          <button type="button">마감별</button>
        </div>
      </header>
      <div className="rsc-document-board__toolbar">
        <span>카테고리 · 미션 카드</span>
        <small>
          {overview.source ?? 'workspace'} · {overview.revision ?? 'live'}
        </small>
      </div>
      <div className="rsc-document-board__categories">
        {overview.categories.map(category => (
          <section key={category.id} className="rsc-document-board__category">
            <header style={{ '--category-color': category.color } as CSSProperties}>
              {category.label}{' '}
              <small>{category.missions?.length ?? category.documents.length}</small>
            </header>
            <div>
              {category.documents.map(document => (
                <article key={document.id} className="rsc-document-board__fallback-card">
                  <strong>{document.title}</strong>
                  <span>
                    {category.label} · 마감 {document.dueDate}
                  </span>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

export function DashboardDocumentViewer({
  overview,
  renderers = {},
  pluginActive = false,
}: {
  overview: WorkspaceDashboardOverviewView;
  renderers?: Partial<Record<string, BlockRenderer>>;
  /** True when at least one viewer plugin is active and has enriched this overview. */
  pluginActive?: boolean;
}) {
  const blocks =
    overview.activeDocument.blocks ??
    overview.activeDocument.lines.map(
      (line, index): DashboardDocumentBlockView => ({
        id: `${overview.activeDocument.id}-${index}`,
        type: 'paragraph',
        text: line,
      }),
    );
  const activeWorkArea = overview.categories.find(
    category => category.id === overview.activeDocument.workAreaId,
  );
  const workAreaColor = activeWorkArea?.color ?? 'var(--primary)';
  const dueDistance = dueDateDistance(overview.activeDocument.dueDate);

  return (
    <div className="rsc-document-viewer">
      <div className="rsc-document-viewer__eyebrow">Active Docs</div>
      <div className="rsc-document-viewer__tabs">
        {overview.documents.map(document => (
          <span key={document.id} data-doc-id={document.id} data-active={document.active ? 'true' : 'false'}>
            <i>{document.icon ?? '📄'}</i>
            {document.title}
          </span>
        ))}
      </div>
      <header>
        <strong>
          <span>{overview.activeDocument.icon ?? '📄'}</span>
          {overview.activeDocument.title}
        </strong>
        <small>
          마지막 동기화 {overview.activeDocument.updatedLabel ?? overview.activeDocument.meta}
        </small>
      </header>
      <div
        className="rsc-document-viewer__document-facts"
        style={{ '--document-work-area-color': workAreaColor } as CSSProperties}
      >
        <span className="rsc-document-viewer__scope-mark" aria-hidden="true" />
        <span className="rsc-document-viewer__scope-text">
          {overview.activeDocument.workAreaLabel}
        </span>
        <time
          className="rsc-document-viewer__due-mark"
          dateTime={overview.activeDocument.dueDate}
        >
          <span>{formatDueDate(overview.activeDocument.dueDate)}</span>
          <small>{dueDistance}</small>
        </time>
      </div>
      {pluginActive && (overview.activeDocument.candidateCount ?? 0) > 0 && (
        <div className="rsc-document-viewer__hint">
          <span>
            <strong>{overview.activeDocument.candidateCount}개</strong> 미션 후보
          </span>
          <small>블록에서 Mission 근거를 확인할 수 있습니다</small>
        </div>
      )}
      <div className="rsc-document-viewer__content">
        {blocks.map(block => {
          const customRender = renderers[block.type];
          return customRender ? (
            <Fragment key={block.id}>{asReactNode(customRender(block))}</Fragment>
          ) : (
            <DocumentBlock key={block.id} block={block} />
          );
        })}
      </div>
    </div>
  );
}
